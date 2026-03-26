import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

function App() {
  const appName = 'PodNova'
  const apiBaseUrl = useMemo(
    () => (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, ''),
    [],
  )
  const aiFacts = useMemo(
    () => [
      'AI can summarize a 100-page report in seconds.',
      'Modern text-to-speech models can generate natural pauses and tone.',
      'Agent workflows improve quality by splitting one task into focused roles.',
      'LLMs do not browse the web by default unless tools are connected.',
      'Prompt quality often matters as much as model size.',
      'Speech generation works best with short, conversational sentences.',
      'Background jobs keep APIs responsive during long AI tasks.',
    ],
    [],
  )
  const [topic, setTopic] = useState('')
  const [jobId, setJobId] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [podcasts, setPodcasts] = useState([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [factIndex, setFactIndex] = useState(0)

  useEffect(() => {
    const fetchPodcasts = async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/podcasts`)
        if (!response.ok) {
          return
        }
        const data = await response.json()
        setPodcasts(data.podcasts || [])
      } catch {
        // Keep UI usable even if podcast listing endpoint fails.
      }
    }

    fetchPodcasts()
  }, [apiBaseUrl])

  useEffect(() => {
    if (!jobId) {
      return
    }

    const intervalId = setInterval(async () => {
      try {
        const statusResponse = await fetch(`${apiBaseUrl}/status/${jobId}`)
        const statusData = await statusResponse.json()
        const nextStatus = statusData.status || 'unknown'
        setStatus(nextStatus)

        if (nextStatus === 'completed' || nextStatus === 'failed') {
          clearInterval(intervalId)

          const resultResponse = await fetch(`${apiBaseUrl}/result/${jobId}`)
          const resultData = await resultResponse.json()
          if (nextStatus === 'failed') {
            setError(resultData.details || resultData.error || 'Job failed')
            setResult(null)
          } else {
            setResult(resultData)
            setError('')
            const podcastsResponse = await fetch(`${apiBaseUrl}/podcasts`)
            if (podcastsResponse.ok) {
              const podcastsData = await podcastsResponse.json()
              setPodcasts(podcastsData.podcasts || [])
            }
          }
        }
      } catch {
        setError('Could not reach backend. Is the API running on port 8000?')
      }
    }, 2500)

    return () => clearInterval(intervalId)
  }, [jobId, apiBaseUrl])

  useEffect(() => {
    if (status !== 'queued' && status !== 'processing') {
      return
    }

    const factTimer = setInterval(() => {
      setFactIndex((current) => (current + 1) % aiFacts.length)
    }, 3500)

    return () => clearInterval(factTimer)
  }, [status, aiFacts.length])

  const handleGenerate = async (event) => {
    event.preventDefault()
    if (!topic.trim()) {
      setError('Please enter a topic first.')
      return
    }

    setIsSubmitting(true)
    setError('')
    setResult(null)
    setStatus('queued')
    setJobId('')

    try {
      const response = await fetch(`${apiBaseUrl}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ topic: topic.trim() }),
      })

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const data = await response.json()
      setJobId(data.job_id)
    } catch {
      setError('Generation failed to start. Check backend logs and API key.')
      setStatus('idle')
    } finally {
      setIsSubmitting(false)
    }
  }

  const statusLabel = {
    idle: 'Idle',
    queued: 'Queued',
    processing: 'Processing',
    completed: 'Completed',
    failed: 'Failed',
  }[status] || status

  const isLoading = status === 'queued' || status === 'processing'

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-2xl shadow-indigo-100 backdrop-blur md:p-9"
      >
        <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">{appName}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900 md:text-5xl">
          Generate AI Debate Podcasts
        </h1>
        <p className="mt-3 max-w-3xl text-slate-600 md:text-lg">
          Enter any topic, let AI agents craft a two-speaker script, and get a polished podcast audio episode.
        </p>

        <form onSubmit={handleGenerate} className="mt-6 flex flex-col gap-3 md:flex-row">
          <input
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none ring-indigo-300 transition focus:ring-2"
            placeholder="Example: Will AI replace software engineers?"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-indigo-300"
          >
            {isSubmitting ? 'Starting...' : 'Generate'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">
            Status: <strong>{statusLabel}</strong>
          </span>
          {!isLoading && jobId && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-indigo-700">
              Job ID: {jobId}
            </span>
          )}
        </div>

        <AnimatePresence mode="wait">
          {isLoading && (
            <motion.div
              key="ai-facts"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 to-sky-50 px-4 py-4"
            >
              <div className="flex items-center gap-3">
                <span className="inline-block h-3 w-3 animate-pulse rounded-full bg-indigo-500" />
                <p className="text-sm font-semibold text-indigo-700">Processing your podcast...</p>
              </div>
              <p className="mt-2 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">Did you know?</span> {aiFacts[factIndex]}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>

      <section className="mt-8 grid gap-6 md:grid-cols-2">
        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.35 }}
          className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-lg shadow-indigo-50"
        >
          <h2 className="text-xl font-semibold text-slate-900">Latest Result</h2>
          {!result && (
            <p className="mt-3 text-slate-600">
              Generate a topic to view dialogue and audio output.
            </p>
          )}
          {result?.audio_url && (
            <div className="mt-4">
              <p className="mb-2 text-sm text-slate-500">Generated Podcast</p>
              <audio controls className="w-full" src={result.audio_url} />
              <a
                href={result.audio_url}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                Open audio in new tab
              </a>
            </div>
          )}
          {Array.isArray(result?.dialogue) && (
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
              {result.dialogue.map((item, index) => (
                <div
                  key={`${item.speaker}-${index}`}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                >
                  <span className="font-semibold text-slate-900">Speaker {item.speaker}:</span>{' '}
                  <span className="text-slate-700">{item.text}</span>
                </div>
              ))}
            </div>
          )}
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.35 }}
          className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-lg shadow-indigo-50"
        >
          <h2 className="text-xl font-semibold text-slate-900">Recent Podcasts</h2>
          {podcasts.length === 0 ? (
            <p className="mt-3 text-slate-600">No podcasts generated yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {podcasts
                .slice()
                .reverse()
                .map((podcast) => (
                  <li
                    key={podcast.filename}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-3"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {podcast.topic || podcast.filename}
                    </p>
                    <audio controls className="mt-2 w-full" src={podcast.audio_url} />
                  </li>
                ))}
            </ul>
          )}
        </motion.article>
      </section>
    </main>
  )
}

export default App
