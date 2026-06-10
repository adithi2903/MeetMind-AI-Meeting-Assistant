import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, Users, Trash2 } from 'lucide-react'
import { listMeetings, deleteMeeting } from '../api'

function HealthBadge({ score }) {
  const color = score >= 70
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400'
    : score >= 40
    ? 'bg-orange-100 text-orange-700 dark:bg-amber-400/10 dark:text-amber-400'
    : 'bg-red-100 text-red-600 dark:bg-red-400/10 dark:text-red-400'
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{score}/100</span>
}

function fmtDuration(secs) {
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}m ${s}s`
}

export default function MeetingList() {
  const [meetings, setMeetings] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    const { data } = await listMeetings()
    setMeetings(data)
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleDelete = async (e, id) => {
    e.preventDefault()
    if (!confirm('Delete this meeting?')) return
    await deleteMeeting(id)
    setMeetings(ms => ms.filter(m => m.id !== id))
  }

  if (loading) return <p className="text-stone-400 dark:text-zinc-500">Loading…</p>
  if (!meetings.length) return (
    <div className="text-center py-20 text-stone-400 dark:text-zinc-500">
      <p className="text-lg">No meetings yet.</p>
      <Link to="/upload" className="text-orange-600 dark:text-amber-400 underline mt-2 inline-block">Upload your first one →</Link>
    </div>
  )

  return (
    <div>
      <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-100 mb-6">All Meetings</h2>
      <div className="space-y-2">
        {meetings.map(m => (
          <Link
            key={m.id}
            to={`/meeting/${m.id}`}
            className="flex items-center justify-between bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl px-5 py-4 hover:border-orange-400/50 dark:hover:border-amber-400/40 hover:bg-stone-50 dark:hover:bg-zinc-700/60 transition-all group"
          >
            <div>
              <p className="font-semibold text-stone-800 dark:text-zinc-100 group-hover:text-orange-600 dark:group-hover:text-amber-400 transition-colors">{m.title}</p>
              <div className="flex items-center gap-4 mt-1 text-xs text-stone-400 dark:text-zinc-500">
                <span className="flex items-center gap-1"><Clock size={11}/>{fmtDuration(m.duration_seconds)}</span>
                <span className="flex items-center gap-1"><Users size={11}/>{m.participants.join(', ')}</span>
                <span>{new Date(m.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {m.health_score != null && <HealthBadge score={m.health_score} />}
              <button
                onClick={e => handleDelete(e, m.id)}
                className="text-stone-300 dark:text-zinc-700 hover:text-red-500 dark:hover:text-red-400 transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
