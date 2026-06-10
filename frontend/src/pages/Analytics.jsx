import { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { getOverview, getActionItems, getHealthTrend, getTopics } from '../api'
import { Link } from 'react-router-dom'

const darkTooltip = {
  contentStyle: { background: '#18181b', border: '1px solid #3f3f46', borderRadius: 8, color: '#e4e4e7' },
  labelStyle: { color: '#a1a1aa' },
}
const lightTooltip = {
  contentStyle: { background: '#fff', border: '1px solid #e7e5e4', borderRadius: 8, color: '#1c1917' },
  labelStyle: { color: '#78716c' },
}

function useIsDark() {
  return document.documentElement.classList.contains('dark')
}

export default function Analytics() {
  const [overview, setOverview] = useState(null)
  const [actionItems, setActionItems] = useState([])
  const [healthTrend, setHealthTrend] = useState([])
  const [topics, setTopics] = useState([])
  const [aiFilter, setAiFilter] = useState('all')
  const [, rerender] = useState(0)

  useEffect(() => {
    getOverview().then(r => setOverview(r.data))
    getHealthTrend().then(r => setHealthTrend(r.data))
    getTopics().then(r => setTopics(r.data.slice(0, 8)))

    // Re-render when theme changes so chart colors update
    const observer = new MutationObserver(() => rerender(n => n + 1))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    getActionItems(aiFilter).then(r => setActionItems(r.data))
  }, [aiFilter])

  if (!overview) return <p className="text-stone-400 dark:text-zinc-500">Loading…</p>

  if (overview.total_meetings === 0) return (
    <div className="text-center py-20 text-stone-400 dark:text-zinc-500">
      <p className="text-lg">No meetings yet.</p>
      <Link to="/upload" className="text-orange-600 dark:text-amber-400 underline mt-2 inline-block">Upload your first one →</Link>
    </div>
  )

  const isDark = useIsDark()
  const tooltip = isDark ? darkTooltip : lightTooltip
  const chartAccent = isDark ? '#fbbf24' : '#ea580c'
  const axisColor = isDark ? '#71717a' : '#a8a29e'

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-100">Analytics</h2>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Total Meetings',   value: overview.total_meetings },
          { label: 'Avg Health Score', value: `${overview.avg_health_score ?? '—'}/100` },
          { label: 'Action Items',     value: overview.total_action_items ?? 0 },
          { label: 'Overdue',          value: overview.overdue_action_items ?? 0, warn: (overview.overdue_action_items ?? 0) > 0 },
        ].map(({ label, value, warn }) => (
          <div key={label} className={`bg-white dark:bg-zinc-800 border rounded-xl px-5 py-4
            ${warn ? 'border-red-200 dark:border-red-400/30' : 'border-stone-200 dark:border-zinc-700'}`}>
            <p className={`text-2xl font-bold ${warn ? 'text-red-500 dark:text-red-400' : 'text-orange-600 dark:text-amber-400'}`}>{value}</p>
            <p className="text-xs text-stone-400 dark:text-zinc-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Health trend */}
      {healthTrend.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
          <h3 className="font-semibold text-stone-700 dark:text-zinc-300 mb-4 text-sm">Health Score Trend</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={healthTrend}>
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltip} />
              <Line type="monotone" dataKey="health_score" stroke={chartAccent} strokeWidth={2} dot={{ fill: chartAccent, r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Topics */}
      {topics.length > 0 && (
        <div className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
          <h3 className="font-semibold text-stone-700 dark:text-zinc-300 mb-4 text-sm">Recurring Topics</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topics} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <YAxis dataKey="topic" type="category" width={150} tick={{ fontSize: 11, fill: axisColor }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltip} />
              <Bar dataKey="count" fill={chartAccent} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Action items */}
      <div className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold text-stone-700 dark:text-zinc-300 text-sm">Action Items</h3>
          <select value={aiFilter} onChange={e => setAiFilter(e.target.value)}
            className="bg-stone-50 dark:bg-zinc-700 border border-stone-200 dark:border-zinc-600 text-stone-700 dark:text-zinc-300 rounded-lg px-3 py-1.5 text-xs focus:outline-none">
            <option value="all">All</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
            <option value="done">Done</option>
          </select>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-stone-400 dark:text-zinc-600 border-b border-stone-100 dark:border-zinc-700">
              <th className="pb-2 font-medium">Task</th>
              <th className="pb-2 font-medium">Assignee</th>
              <th className="pb-2 font-medium">Deadline</th>
              <th className="pb-2 font-medium">Meeting</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {actionItems.map((ai, i) => (
              <tr key={i} className="border-b border-stone-100 dark:border-zinc-700/60 last:border-0">
                <td className="py-2.5 pr-4 text-stone-700 dark:text-zinc-300">{ai.task}</td>
                <td className="py-2.5 pr-4 text-stone-400 dark:text-zinc-500 text-xs">{ai.assignee || '—'}</td>
                <td className="py-2.5 pr-4 text-stone-400 dark:text-zinc-500 text-xs">{ai.deadline || '—'}</td>
                <td className="py-2.5 pr-4 text-stone-400 dark:text-zinc-500 text-xs">{ai.meeting_title}</td>
                <td className="py-2.5">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium
                    ${ai.status === 'done'    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400' :
                      ai.status === 'overdue' ? 'bg-red-100 text-red-600 dark:bg-red-400/10 dark:text-red-400' :
                      'bg-orange-100 text-orange-700 dark:bg-amber-400/10 dark:text-amber-400'}`}>
                    {ai.status}
                  </span>
                </td>
              </tr>
            ))}
            {actionItems.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-stone-300 dark:text-zinc-600 text-sm">No items</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
