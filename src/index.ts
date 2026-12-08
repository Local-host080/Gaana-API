/**
 * Main application entry point and Hono app configuration.
 * Adds a private PurpleWave search proxy without exposing the Gaana API key.
 */

import { Hono } from 'hono'
import { applyCommonMiddleware, authMiddleware } from './middleware/index.js'
import router from './routes/index.js'
import { showBanner } from './utils/banner.js'
import { gaanaService } from './services/instances.js'

const creditsInfo = {
  project: 'Unofficial Gaana API',
  author: 'notdeltaxd',
  repository: 'https://github.com/notdeltaxd/Gaana-API',
  license: 'Apache-2.0',
  notice: 'Please retain attribution when using this project.'
}

const apiApp = new Hono()
applyCommonMiddleware(apiApp)
apiApp.use('*', authMiddleware)

apiApp.get('/credits', (c) => c.json(gaanaService.formatResponse(creditsInfo)))
apiApp.get('/', (c) => c.json(gaanaService.formatResponse({
  message: 'Welcome to the Unofficial Gaana API',
  status: 'online',
  endpoints: {
    search: {
      global: '/api/search?q={query}&limit={n}',
      songs: '/api/search/songs?q={query}&limit={n}',
      albums: '/api/search/albums?q={query}&limit={n}',
      playlists: '/api/search/playlists?q={query}&limit={n}',
      artists: '/api/search/artists?q={query}&limit={n}'
    },
    details: {
      song: '/api/songs/{seokey}', album: '/api/albums/{seokey}',
      playlist: '/api/playlists/{seokey}', artist: '/api/artists/{seokey}',
      lyrics: '/api/lyrics/{seokey}'
    },
    browse: {
      trending: '/api/trending?language={hi,en}&limit={n}',
      charts: '/api/charts?limit={n}',
      newReleases: '/api/new-releases?language={hi,en}&page={n}',
      albumList: '/api/album-list?language={hindi,punjabi...}&page={n}',
      lyricsList: '/api/lyrics?page={n}'
    },
    media: { stream: '/api/stream/{track_id}?quality={low,medium,high}' },
    system: { health: '/api/health', credits: '/api/credits' }
  }
})))
apiApp.route('', router)

const app = new Hono()
applyCommonMiddleware(app)

app.get('/', (c) => c.json(gaanaService.formatResponse({
  message: '🎵 Unofficial Gaana API is online!',
  note: 'All API endpoints are available at /api',
  quickStart: 'Visit /api to see all available endpoints'
})))
app.get('/credits', (c) => c.json(gaanaService.formatResponse(creditsInfo)))

// Private PurpleWave search proxy. The browser sends its Supabase session JWT;
// this server validates it and keeps API_KEY private on the server.
const allowedPurpleWaveUsers = new Set([
  '0f86bdcd-85bd-4f55-b91f-443ed3a5ef7b', // Cuttu
  'e976d007-5068-4093-bb3b-c469ee345ed4'  // Owner
])
const searchCache = new Map<string, { expires: number; payload: unknown }>()
const requestWindows = new Map<string, { start: number; count: number }>()

function asArray(payload: any): any[] {
  const candidates = [
    payload?.data?.results,
    payload?.data?.songs,
    payload?.data,
    payload?.results,
    payload?.songs
  ]
  return candidates.find(Array.isArray) || []
}

function imageUrl(value: any): string | undefined {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    const last = value[value.length - 1]
    return typeof last === 'string' ? last : last?.url
  }
  return value?.url
}

function durationLabel(value: unknown): string {
  const seconds = Math.max(0, Math.floor(Number(value) || 0))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
export default app
