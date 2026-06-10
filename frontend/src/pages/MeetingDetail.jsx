import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, CheckSquare, AlertTriangle, Zap, MessageSquare } from 'lucide-react'
import { getMeeting, renameSpeakers } from '../api'

const SENTIMENT_STYLE = {
  positive: 'text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-400/10',
  neutral:  'text-stone-500 bg-stone-100 dark:text-zinc-400 dark:bg-zinc-700',
  negative: 'text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-400/10',
}

function fmtTime(secs) {
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

const TABS = ['transcript', 'summary', 'action-items', 'speakers']

export default function MeetingDetail() {
  const { id } = useParams()
  const [meeting, setMeeting] = useState(null)
  const [tab, setTab] = useState('transcript')
  const [renameMap, setRenameMap] = useState({})
  const [renaming, setRenaming] = useState(false)

  useEffect(() => {
    getMeeting(id).then(r => {
      setMeeting(r.data)
      const speakers = [...new Set(r.data.transcript.map(s => s.speaker))]
      const initial = {}
      speakers.forEach(sp => { initial[sp] = sp })
      setRenameMap(initial)
    })
  }, [id])

  const handleRename = async () => {
    setRenaming(true)
    await renameSpeakers(id, renameMap)
    const { data } = await getMeeting(id)
    setMeeting(data)
    setRenaming(false)
  }

  if (!meeting) return <p className="text-stone-400 dark:text-zinc-500">Loading…</p>

  const { analysis } = meeting

  return (
    <div className="max-w-4xl mx-auto">
      <Link to="/" className="flex items-center gap-1 text-sm text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-300 mb-5 transition-colors">
        <ArrowLeft size={13} /> All meetings
      </Link>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-100">{meeting.title}</h2>
          <p className="text-sm text-stone-400 dark:text-zinc-500 mt-1">
            {new Date(meeting.created_at).toLocaleString()} · {meeting.participants.join(', ')}
          </p>
        </div>
        {analysis && (
          <div className="text-center bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl px-5 py-3">
            <p className="text-3xl font-bold text-orange-600 dark:text-amber-400">{analysis.health_score}</p>
            <p className="text-xs text-stone-400 dark:text-zinc-500 mt-0.5">Health Score</p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-stone-200 dark:border-zinc-800 mb-6">
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors
              ${tab === t
                ? 'border-b-2 border-orange-600 dark:border-amber-400 text-orange-600 dark:text-amber-400'
                : 'text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-200'}`}>
            {t.replace('-', ' ')}
          </button>
        ))}
      </div>

      {/* Transcript */}
      {tab === 'transcript' && (
        <div className="space-y-3">
          {meeting.transcript.map((seg, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-20 shrink-0 text-right">
                <span className="text-xs font-mono text-stone-300 dark:text-zinc-600">{fmtTime(seg.start)}</span>
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs font-semibold text-orange-600 dark:text-amber-400">{seg.speaker}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${SENTIMENT_STYLE[seg.sentiment] || SENTIMENT_STYLE.neutral}`}>
                    {seg.sentiment}
                  </span>
                </div>
                <p className="text-sm text-stone-700 dark:text-zinc-300">{seg.text}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {tab === 'summary' && analysis && (
        <div className="space-y-4">
          {[
            { icon: <MessageSquare size={14}/>, title: 'Summary', content: analysis.summary, prose: true },
          ].map(({ icon, title, content, prose }) => (
            <section key={title} className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
              <h3 className="font-semibold text-stone-700 dark:text-zinc-300 mb-2 flex items-center gap-2 text-sm text-orange-600 dark:text-amber-400">
                {icon}{title}
              </h3>
              <p className="text-stone-500 dark:text-zinc-400 text-sm leading-relaxed">{content}</p>
            </section>
          ))}

          <section className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2 text-sm text-orange-600 dark:text-amber-400">
              <Zap size={14}/>Decisions
            </h3>
            <ul className="space-y-1.5">
              {analysis.decisions.map((d, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-stone-500 dark:text-zinc-400">
                  <span className="text-orange-500 dark:text-amber-400 mt-0.5">·</span>{d}
                </li>
              ))}
            </ul>
          </section>

          {analysis.risks.length > 0 && (
            <section className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
              <h3 className="font-semibold mb-3 flex items-center gap-2 text-sm text-orange-600 dark:text-amber-400">
                <AlertTriangle size={14}/>Risks & Unresolved
              </h3>
              <ul className="space-y-1.5">
                {analysis.risks.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-stone-500 dark:text-zinc-400">
                    <span className="text-red-500 dark:text-red-400 mt-0.5">·</span>{r}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl p-5">
            <h3 className="font-semibold text-stone-700 dark:text-zinc-300 mb-4 text-sm">Health Breakdown</h3>
            {Object.entries(analysis.health_breakdown).map(([key, val]) => (
              <div key={key} className="mb-3">
                <div className="flex justify-between text-xs text-stone-400 dark:text-zinc-500 mb-1">
                  <span className="capitalize">{key}</span><span>{val}/100</span>
                </div>
                <div className="w-full bg-stone-100 dark:bg-zinc-700 rounded-full h-1.5">
                  <div className="bg-orange-500 dark:bg-amber-400 h-1.5 rounded-full" style={{width:`${val}%`}}/>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* Action Items */}
      {tab === 'action-items' && analysis && (
        <div className="space-y-2">
          {analysis.action_items.map((ai, i) => (
            <div key={i} className="bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl px-4 py-3 flex items-start gap-3">
              <CheckSquare size={16} className="text-orange-500 dark:text-amber-400 mt-0.5 shrink-0"/>
              <div className="flex-1">
                <p className="text-sm text-stone-800 dark:text-zinc-200">{ai.task}</p>
                <div className="flex gap-3 mt-1 text-xs text-stone-400 dark:text-zinc-500">
                  {ai.assignee && <span>👤 {ai.assignee}</span>}
                  {ai.deadline && <span>📅 {ai.deadline}</span>}
                  <span className={`px-1.5 py-0.5 rounded font-medium
                    ${ai.status === 'done'    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400' :
                      ai.status === 'overdue' ? 'bg-red-100 text-red-600 dark:bg-red-400/10 dark:text-red-400' :
                      'bg-orange-100 text-orange-700 dark:bg-amber-400/10 dark:text-amber-400'}`}>
                    {ai.status}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Rename Speakers */}
      {tab === 'speakers' && (
        <div className="space-y-4">
          <p className="text-sm text-stone-400 dark:text-zinc-500">Map auto-generated labels to real names.</p>
          {Object.keys(renameMap).map(sp => (
            <div key={sp} className="flex items-center gap-3">
              <span className="w-32 text-sm font-mono text-stone-400 dark:text-zinc-500">{sp}</span>
              <span className="text-stone-300 dark:text-zinc-700">→</span>
              <input
                value={renameMap[sp]}
                onChange={e => setRenameMap(prev => ({...prev, [sp]: e.target.value}))}
                className="bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-700 rounded-lg px-3 py-1.5 text-sm text-stone-900 dark:text-zinc-100 focus:outline-none focus:border-orange-400 dark:focus:border-amber-400/60 transition-colors"
              />
            </div>
          ))}
          <button onClick={handleRename} disabled={renaming}
            className="bg-orange-600 dark:bg-amber-400 text-white dark:text-zinc-950 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-orange-500 dark:hover:bg-amber-300 disabled:opacity-40 transition-colors">
            {renaming ? 'Saving…' : 'Save Names'}
          </button>
        </div>
      )}
    </div>
  )
}
