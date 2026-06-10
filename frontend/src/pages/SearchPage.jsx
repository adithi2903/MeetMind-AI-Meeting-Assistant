import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, Loader2 } from 'lucide-react'
import { searchMeetings } from '../api'

const EXAMPLE_QUERIES = [
  'What did we decide about pricing?',
  'When was the onboarding issue first discussed?',
  'What are the pending action items for the dev team?',
]

export default function SearchPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSearch = async (q) => {
    const searchQ = q || query
    if (!searchQ.trim()) return
    setLoading(true)
    const { data } = await searchMeetings(searchQ)
    setResults(data.results)
    setLoading(false)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-100 mb-6">Search Meetings</h2>

      <div className="flex gap-2 mb-4">
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          placeholder="Ask anything about past meetings…"
          className="flex-1 bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-stone-900 dark:text-zinc-100 placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:border-orange-400 dark:focus:border-amber-400/60 transition-colors"
        />
        <button onClick={() => handleSearch()} disabled={loading}
          className="bg-orange-600 dark:bg-amber-400 text-white dark:text-zinc-950 px-4 py-2.5 rounded-lg hover:bg-orange-500 dark:hover:bg-amber-300 disabled:opacity-40 transition-colors">
          {loading ? <Loader2 size={17} className="animate-spin"/> : <Search size={17}/>}
        </button>
      </div>

      {!results && (
        <div className="space-y-2 mt-6">
          <p className="text-xs text-stone-400 dark:text-zinc-600 uppercase tracking-wider mb-3">Try asking</p>
          {EXAMPLE_QUERIES.map(q => (
            <button key={q} onClick={() => { setQuery(q); handleSearch(q) }}
              className="block w-full text-left text-sm text-stone-500 dark:text-zinc-400 bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-lg px-4 py-3 hover:border-orange-400/50 dark:hover:border-amber-400/40 hover:text-stone-800 dark:hover:text-zinc-100 transition-colors">
              {q}
            </button>
          ))}
        </div>
      )}

      {results && (
        <div className="space-y-3 mt-4">
          <p className="text-sm text-stone-400 dark:text-zinc-500">{results.length} result{results.length !== 1 ? 's' : ''}</p>
          {results.length === 0 && <p className="text-stone-400 dark:text-zinc-500 text-sm">No matches found.</p>}
          {results.map((r, i) => (
            <Link key={i} to={`/meeting/${r.meeting_id}`}
              className="block bg-white dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700 rounded-xl px-5 py-4 hover:border-orange-400/50 dark:hover:border-amber-400/40 transition-all">
              <div className="flex justify-between mb-2">
                <span className="font-semibold text-stone-800 dark:text-zinc-100 text-sm">{r.meeting_title}</span>
                <span className="text-xs text-stone-400 dark:text-zinc-500">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-sm text-stone-500 dark:text-zinc-400 italic">"{r.excerpt}"</p>
              <div className="mt-2 text-xs text-orange-500 dark:text-amber-400/70">
                {Math.round(r.relevance_score * 100)}% match
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
