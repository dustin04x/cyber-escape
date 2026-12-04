import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../../src/App'
import { I18nProvider } from '../../src/i18n/I18n'
import { ServicesProvider } from '../../src/services/Services'
import { createApi, FRONT_ONLY, type Api } from '../../src/services/api'
import { createShared, type SharedMemory } from '../../src/services/shared'

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

function stubApi(routes: Record<string, unknown>) {
  const calls: { path: string; body: unknown }[] = []
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input)
    calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : null })
    return path in routes ? reply(routes[path]) : reply({ error: 'unavailable' }, 503)
  }) as typeof fetch
  return { api: createApi(true, fetcher), calls }
}

const UP = { ai: 'live', data: 'live', simulated: true }
const noShared = createShared(undefined, undefined)

function open(api: Api, shared: SharedMemory = noShared) {
  render(
    <I18nProvider>
      <ServicesProvider api={api} shared={shared}>
        <App />
      </ServicesProvider>
    </I18nProvider>,
  )
  return userEvent.setup()
}

async function enterAndOpen(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(screen.getByRole('button', { name: 'Entrer dans le couloir' }))
  await user.click(screen.getByRole('button', { name }))
}

beforeEach(() => localStorage.clear())

describe('api client', () => {
  it('goes front only when the API is unreachable or answers nonsense', async () => {
    const broken = createApi(true, (async () => {
      throw new Error('offline')
    }) as typeof fetch)
    expect(await broken.status()).toEqual(FRONT_ONLY)
    expect(await createApi(true, (async () => new Response('<html>')) as typeof fetch).status()).toEqual(FRONT_ONLY)
    expect(await createApi(false).ask('dart', 'fr', 'q')).toEqual({ ok: false, error: 'unreachable' })
  })

  it('reads the shared memory with the publishable key only, and gives null on failure', async () => {
    const seen: [string, HeadersInit | undefined][] = []
    const shared = createShared('https://db.example/', 'sb_publishable_test', (async (u: RequestInfo | URL, init?: RequestInit) => {
      seen.push([String(u), init?.headers])
      return reply([{ exhibit_id: 'dart', kept_count: 4 }])
    }) as typeof fetch)
    expect(await shared.counts()).toEqual({ dart: 4 })
    expect(seen[0]).toEqual(['https://db.example/rest/v1/exhibit_stats?select=exhibit_id,kept_count', { apikey: 'sb_publishable_test' }])
    expect(await createShared('https://db.example', 'k', (async () => reply({}, 500)) as typeof fetch).room('fr')).toBeNull()
  })
})

describe('with the API down', () => {
  it('disables both switches with a reason and still answers the canned questions', async () => {
    const user = open(createApi(false))
    expect(screen.getByRole('button', { name: 'IA : non' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Mémoire collective : non' })).toBeDisabled()
    expect(screen.getByText('Souvenirs pré-écrits')).toBeInTheDocument()
    await enterAndOpen(user, /Philae/)
    await user.click(screen.getByRole('button', { name: "Qui l'a fait ?" }))
    expect(screen.getByText("La mission Rosetta de l'ESA.")).toBeInTheDocument()
    expect(screen.getByText(/Souvenir net\. Source : ESA.*réponse pré-écrite/)).toBeInTheDocument()
    expect(screen.getByLabelText('Votre question (160 caractères)')).toBeDisabled()
  })

  it("shows the seed inventions in the visitors' room and says why publishing is off", async () => {
    const user = open(createApi(false))
    await enterAndOpen(user, /Le musée lui-même/)
    expect(screen.getByText('Machine à plier en algue pour arroser')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Exposer mon invention' })).toBeDisabled()
    expect(screen.getByText("Fabriquez d'abord une invention dans l'Atelier (2032).")).toBeInTheDocument()
  })
})

describe('with the API up', () => {
  it('sends nothing until the AI switch is on, then asks Lune and shows the tag', async () => {
    const { api, calls } = stubApi({ '/api/status': UP, '/api/ask': { text: 'Réponse.', source: 'mock', mark: 'blurry' } })
    const user = open(api)
    const toggle = screen.getByRole('button', { name: 'IA : non' })
    await waitFor(() => expect(toggle).toBeEnabled())
    expect(calls.map((c) => c.path)).toEqual(['/api/status'])
    await user.click(toggle)
    expect(screen.getByText(/envoyées à un service d'IA/)).toBeInTheDocument()
    await enterAndOpen(user, /Philae/)
    await user.type(screen.getByLabelText('Votre question (160 caractères)'), 'Quelle couleur ?{Enter}')
    expect(await screen.findByText('Réponse.')).toBeInTheDocument()
    expect(screen.getByText(/Souvenir flou.*réponse simulée, sans IA/)).toBeInTheDocument()
    expect(calls.at(-1)?.body).toEqual({ exhibitId: 'philae', lang: 'fr', question: 'Quelle couleur ?' })
  })

  it('writes a template letter without the AI and a server letter with it', async () => {
    const { api, calls } = stubApi({ '/api/status': UP, '/api/letter': { text: 'Lettre du serveur', source: 'mock', mark: 'imagined' } })
    window.history.replaceState(null, '', '/#s=a1kw-x')
    const user = open(api)
    const button = await screen.findByRole('button', { name: 'Écrire ma lettre de 2046' })
    await user.click(button)
    expect(screen.getByText(/Chère voyageuse/)).toBeInTheDocument()
    expect(calls).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: 'IA : non' }))
    await user.click(button)
    expect(await screen.findByText('Lettre du serveur')).toBeInTheDocument()
  })

  it('publishes only a server signed payload, with the memory switch on', async () => {
    const signed = { data: '{}', expires: 9, signature: 's' }
    const { api, calls } = stubApi({ '/api/status': UP, '/api/room/sign': { signed, plaque: {} }, '/api/room/publish': { id: 'x' } })
    window.history.replaceState(null, '', '/#s=a0-012')
    const user = open(api)
    const toggle = screen.getByRole('button', { name: 'Mémoire collective : non' })
    await waitFor(() => expect(toggle).toBeEnabled())
    await user.click(screen.getByRole('button', { name: /Le musée lui-même/ }))
    expect(screen.getByRole('button', { name: 'Exposer mon invention' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Fermer' }))
    await user.click(toggle)
    await user.click(screen.getByRole('button', { name: /Le musée lui-même/ }))
    await user.click(screen.getByRole('button', { name: 'Exposer mon invention' }))
    expect(await screen.findByText('Votre invention est exposée pour 30 jours.')).toBeInTheDocument()
    expect(calls.at(-1)).toEqual({ path: '/api/room/publish', body: signed })
  })
})
