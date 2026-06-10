import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, Loader2, CheckCircle } from 'lucide-react'
import { uploadMeeting, getMeetingStatus } from '../api'

export default function Upload() {
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState('idle')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const inputRef = useRef()

  const handleDrop = (e) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) setFile(f)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) return
    setError('')
    setPhase('uploading')
    try {
      const { data } = await uploadMeeting(file, title, setProgress)
      const { meeting_id } = data
      setPhase('processing')
      const poll = setInterval(async () => {
        const { data: s } = await getMeetingStatus(meeting_id)
        if (s.status === 'done') {
          clearInterval(poll); setPhase('done')
          setTimeout(() => navigate(`/meeting/${meeting_id}`), 1200)
        } else if (s.status.startsWith('error')) {
          clearInterval(poll); setError(s.status); setPhase('error')
        }
      }, 3000)
    } catch (err) { setError(err.message); setPhase('error') }
  }

  return (
    <div className="max-w-xl mx-auto">
      <h2 className="text-2xl font-bold text-stone-900 dark:text-zinc-100 mb-6">Upload Meeting</h2>
      <form onSubmit={handleSubmit} className="space-y-4">

        <div
          onDrop={handleDrop}
          onDragOver={e => e.preventDefault()}
          onClick={() => inputRef.current.click()}
          className="border-2 border-dashed border-stone-300 dark:border-zinc-700 rounded-xl p-10 text-center cursor-pointer hover:border-orange-400/70 dark:hover:border-amber-400/60 hover:bg-orange-50/40 dark:hover:bg-zinc-800/60 transition-colors"
        >
          <UploadIcon className="mx-auto mb-3 text-stone-400 dark:text-zinc-600" size={36} />
          {file
            ? <p className="font-medium text-stone-800 dark:text-zinc-100">{file.name}</p>
            : <p className="text-stone-400 dark:text-zinc-500">Drag & drop audio or <span className="text-orange-600 dark:text-amber-400">browse</span></p>
          }
          <p className="text-xs text-stone-300 dark:text-zinc-600 mt-1">MP3, MP4, WAV, M4A, OGG, WebM</p>
          <input ref={inputRef} type="file" accept=".mp3,.mp4,.wav,.m4a,.ogg,.webm" className="hidden" onChange={e => setFile(e.target.files[0])} />
        </div>

        <input
          type="text"
          placeholder="Meeting title (optional)"
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="w-full bg-white dark:bg-zinc-800 border border-stone-300 dark:border-zinc-700 rounded-lg px-4 py-2.5 text-sm text-stone-900 dark:text-zinc-100 placeholder-stone-400 dark:placeholder-zinc-500 focus:outline-none focus:border-orange-400 dark:focus:border-amber-400/60 transition-colors"
        />

        <button
          type="submit"
          disabled={!file || phase !== 'idle'}
          className="w-full bg-orange-600 dark:bg-amber-400 text-white dark:text-zinc-950 rounded-lg py-2.5 font-semibold hover:bg-orange-500 dark:hover:bg-amber-300 disabled:opacity-40 transition-colors"
        >
          {phase === 'idle'       && 'Process Meeting'}
          {phase === 'uploading'  && `Uploading… ${progress}%`}
          {phase === 'processing' && 'Transcribing & Analyzing…'}
          {phase === 'done'       && '✓ Done! Redirecting…'}
          {phase === 'error'      && 'Retry'}
        </button>

        {(phase === 'uploading' || phase === 'processing') && (
          <div className="w-full bg-stone-200 dark:bg-zinc-800 rounded-full h-1">
            <div className="bg-orange-500 dark:bg-amber-400 h-1 rounded-full transition-all"
              style={{ width: phase === 'processing' ? '100%' : `${progress}%` }} />
          </div>
        )}

        {phase === 'processing' && (
          <div className="flex items-center gap-2 text-sm text-stone-400 dark:text-zinc-400">
            <Loader2 size={15} className="animate-spin text-orange-500 dark:text-amber-400" />
            Running Whisper + diarization + analysis…
          </div>
        )}

        {phase === 'done' && (
          <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle size={15} /> Meeting processed successfully
          </div>
        )}

        {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
      </form>
    </div>
  )
}
