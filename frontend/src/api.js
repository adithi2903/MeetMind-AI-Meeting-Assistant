import axios from 'axios'

const api = axios.create({ baseURL: '' })  // proxied via vite

// ── Meetings ──────────────────────────────────────────────────────────────────
export const uploadMeeting = (file, title, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  form.append('title', title || file.name.replace(/\.[^.]+$/, ''))
  return api.post('/meetings/upload', form, {
    onUploadProgress: e => onProgress?.(Math.round((e.loaded / e.total) * 100))
  })
}

export const getMeetingStatus = (id) => api.get(`/meetings/${id}/status`)
export const listMeetings = () => api.get('/meetings/')
export const getMeeting = (id) => api.get(`/meetings/${id}`)
export const deleteMeeting = (id) => api.delete(`/meetings/${id}`)
export const renameSpeakers = (meeting_id, mappings) =>
  api.post('/meetings/rename-speakers', { meeting_id, mappings })

// ── Search ────────────────────────────────────────────────────────────────────
export const searchMeetings = (query, top_k = 5) =>
  api.post('/search/', { query, top_k })

// ── Analytics ─────────────────────────────────────────────────────────────────
export const getOverview = () => api.get('/analytics/overview')
export const getActionItems = (status = 'all') =>
  api.get(`/analytics/action-items?status=${status}`)
export const getHealthTrend = () => api.get('/analytics/health-trend')
export const getTopics = () => api.get('/analytics/topics')
