import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { analyticsAPI } from '../../api/endpoints';
import { BarChart3, TrendingUp, Users, Clock, Monitor } from 'lucide-react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadAnalytics(); }, [period]);

  async function loadAnalytics() {
    setLoading(true);
    try {
      const { data: res } = await analyticsAPI.getViewers({ days: period });
      if (res.success) setData(res.data);
    } catch {} finally { setLoading(false); }
  }

  if (loading) return <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;

  const chartTheme = {
    bg: '#0f172a', grid: '#1e293b', text: '#64748b', brand: '#3381ff', brand2: '#59a3ff',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-header">Analytics</h1>
        <div className="flex gap-2">
          {[7, 14, 30].map(d => (
            <button key={d} onClick={() => setPeriod(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${period === d ? 'gradient-bg text-white' : 'text-surface-400 hover:text-white hover:bg-surface-800'}`}>
              {d}D
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Broadcasts', value: data?.broadcastStats?.total_broadcasts || 0, icon: BarChart3, color: 'text-brand-400' },
          { label: 'Total Viewers', value: data?.broadcastStats?.total_all_viewers || 0, icon: Users, color: 'text-emerald-400' },
          { label: 'Peak Viewers', value: data?.broadcastStats?.peak_all_viewers || 0, icon: TrendingUp, color: 'text-amber-400' },
          { label: 'Avg Duration', value: data?.broadcastStats?.avg_duration ? `${Math.round(data.broadcastStats.avg_duration / 60)}m` : '0m', icon: Clock, color: 'text-violet-400' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-surface-400 mb-1">{s.label}</p>
                <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              </div>
              <s.icon className={`w-5 h-5 ${s.color} opacity-50`} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Daily Viewers Chart */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Daily Viewer Activity</h3>
        <div className="h-64">
          <ResponsiveContainer>
            <AreaChart data={data?.dailyViewers || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
              <XAxis dataKey="date" tick={{ fill: chartTheme.text, fontSize: 11 }} tickFormatter={v => v?.slice(5)} />
              <YAxis tick={{ fill: chartTheme.text, fontSize: 11 }} />
              <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f1f5f9' }} />
              <Area type="monotone" dataKey="unique_classrooms" stroke={chartTheme.brand} fill={chartTheme.brand} fillOpacity={0.15} strokeWidth={2} name="Classrooms" />
              <Area type="monotone" dataKey="total_events" stroke={chartTheme.brand2} fill={chartTheme.brand2} fillOpacity={0.1} strokeWidth={2} name="Events" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Classrooms */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Monitor className="w-5 h-5 text-brand-400" /> Most Active Classrooms
          </h3>
          <div className="space-y-3">
            {data?.topClassrooms?.length > 0 ? data.topClassrooms.map((c, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-bold text-surface-500 w-5">{i + 1}</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-white">{c.name}</span>
                    <span className="text-xs text-surface-400">{c.view_count} views</span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-800 rounded-full overflow-hidden">
                    <div className="h-full gradient-bg rounded-full" style={{ width: `${Math.min(100, (c.view_count / (data.topClassrooms[0]?.view_count || 1)) * 100)}%` }} />
                  </div>
                </div>
              </div>
            )) : <p className="text-sm text-surface-500 text-center py-4">No data yet</p>}
          </div>
        </motion.div>

        {/* Hourly Distribution */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Hourly Activity</h3>
          <div className="h-48">
            <ResponsiveContainer>
              <BarChart data={data?.hourlyDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                <XAxis dataKey="hour" tick={{ fill: chartTheme.text, fontSize: 10 }} />
                <YAxis tick={{ fill: chartTheme.text, fontSize: 10 }} />
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f1f5f9' }} />
                <Bar dataKey="count" fill={chartTheme.brand} radius={[4, 4, 0, 0]} name="Events" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
