import { useEffect, useState, type FormEvent } from 'react'
import { BrandMark } from './components/BrandMark.tsx'
import { CardsTab } from './components/CardsTab.tsx'
import type { PlayerCardData } from './components/PlayerCard.tsx'
import './App.css'

type User = {
  id: number
  username: string
  timePacks: number
  gameplayPacks: number
  bronzeShards: number
  silverShards: number
  goldShards: number
  diamondShards: number
  specialShards: number
  lastTimePackClaim: string
  createTime: string
}

type GoogleProfile = {
  email: string
  name: string
}

type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out', error: string | null }
  | { status: 'needs-username', google: GoogleProfile }
  | { status: 'signed-in', google: GoogleProfile, user: User }

type TabId = 'home' | 'cards' | 'play'

const tabs: Array<{ id: TabId, label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'cards', label: 'Cards' },
  { id: 'play', label: 'Play' }
]

const upcoming = [
  {
    number: '01',
    title: 'Card engine',
    description:
      'Player cards and shared rules that both the client and server can trust.'
  },
  {
    number: '02',
    title: 'Data pipeline',
    description:
      'Turn the Football Manager export into a compact, playable card set.'
  },
  {
    number: '03',
    title: 'Online matches',
    description:
      'Real-time rooms, reconnects, and authoritative game state on the home server.'
  }
]

function GoogleMark () {
  return (
    <svg className='google-button__mark' viewBox='0 0 24 24' aria-hidden='true'>
      <path
        fill='#4285F4'
        d='M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.46a5.52 5.52 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.58-5.17 3.58-8.83Z'
      />
      <path
        fill='#34A853'
        d='M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3.01c-1.08.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.28v3.11A12 12 0 0 0 12 24Z'
      />
      <path
        fill='#FBBC05'
        d='M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.6H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l4-3.11Z'
      />
      <path
        fill='#EA4335'
        d='M12 4.76c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.96 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11C6.22 6.87 8.87 4.76 12 4.76Z'
      />
    </svg>
  )
}

function UsernameForm ({
  google,
  onCreated,
  onLogout
}: {
  google: GoogleProfile
  onCreated: (user: User) => void
  onLogout: () => void
}) {
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit (event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username })
      })
      const payload = await response.json().catch(() => null) as {
        user?: User
        message?: string
      } | null

      if (!response.ok || !payload?.user) {
        setError(payload?.message ?? 'Could not create your username')
        return
      }

      onCreated(payload.user)
    } catch {
      setError('Could not reach the server')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className='auth-card' aria-labelledby='username-title'>
      <p className='pitch-card__label'>One last step</p>
      <h2 id='username-title' className='auth-card__title'>
        Pick your manager name
      </h2>
      <p className='auth-card__copy'>
        Signed in as {google.name || google.email}. Choose the username other
        players will see at the table.
      </p>

      <form className='username-form' onSubmit={handleSubmit}>
        <label htmlFor='username'>Username</label>
        <input
          id='username'
          name='username'
          type='text'
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          placeholder='e.g. gaffer_92'
          autoComplete='username'
          minLength={3}
          maxLength={20}
          pattern='[A-Za-z0-9_]+'
          required
        />
        <p className='username-form__hint'>
          3-20 characters: letters, numbers, and underscores.
        </p>
        {error && <p className='auth-card__error' role='alert'>{error}</p>}
        <button className='primary-button' type='submit' disabled={submitting}>
          {submitting ? 'Creating…' : 'Create username'}
        </button>
      </form>

      <button className='text-button' type='button' onClick={onLogout}>
        Use a different Google account
      </button>
    </section>
  )
}

function ProfileCard ({
  google,
  user,
  onLogout
}: {
  google: GoogleProfile
  user: User
  onLogout: () => void
}) {
  const initial = (user.username[0] ?? '?').toUpperCase()

  return (
    <section className='pitch-card profile-card' aria-labelledby='profile-title'>
      <div className='profile-card__head'>
        <div className='profile-card__avatar' aria-hidden='true'>
          {initial}
        </div>
        <div className='profile-card__identity'>
          <p className='pitch-card__label'>Manager</p>
          <h2 id='profile-title' className='pitch-card__title'>
            {user.username}
          </h2>
          <p className='profile-card__email'>{google.email}</p>
        </div>
        <button className='text-button' type='button' onClick={onLogout}>
          Log out
        </button>
      </div>

      <dl className='pitch-card__stats'>
        <div>
          <dt>Time packs</dt>
          <dd>{user.timePacks}</dd>
        </div>
        <div>
          <dt>Gameplay packs</dt>
          <dd>{user.gameplayPacks}</dd>
        </div>
        <div>
          <dt>Bronze shards</dt>
          <dd>{user.bronzeShards}</dd>
        </div>
        <div>
          <dt>Silver shards</dt>
          <dd>{user.silverShards}</dd>
        </div>
        <div>
          <dt>Gold shards</dt>
          <dd>{user.goldShards}</dd>
        </div>
        <div>
          <dt>Diamond shards</dt>
          <dd>{user.diamondShards}</dd>
        </div>
        <div>
          <dt>Special shards</dt>
          <dd>{user.specialShards}</dd>
        </div>
      </dl>
    </section>
  )
}

function PlayTab () {
  return (
    <section className='tab-panel play-tab' aria-labelledby='play-title'>
      <p className='eyebrow'>Play</p>
      <h1 id='play-title' className='tab-panel__title'>Coming soon</h1>
      <p className='tab-message'>
        Online matches are almost ready. Check back soon.
      </p>
    </section>
  )
}

function App () {
  const [auth, setAuth] = useState<AuthState>({ status: 'loading' })
  const [activeTab, setActiveTab] = useState<TabId>('home')
  const [cards, setCards] = useState<PlayerCardData[]>([])
  const [cardsLoading, setCardsLoading] = useState(false)
  const [cardsError, setCardsError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const authError = params.get('auth') === 'error'

    if (authError) {
      window.history.replaceState({}, '', window.location.pathname)
    }

    async function loadSession () {
      try {
        const response = await fetch('/auth/me', {
          credentials: 'include'
        })

        if (cancelled) {
          return
        }

        if (response.status === 401) {
          setAuth({
            status: 'signed-out',
            error: authError
              ? 'Google sign-in failed. Please try again.'
              : null
          })
          return
        }

        if (!response.ok) {
          throw new Error('Session request failed')
        }

        const data = await response.json() as {
          google: GoogleProfile
          user: User | null
        }

        if (cancelled) {
          return
        }

        setAuth(
          data.user
            ? { status: 'signed-in', google: data.google, user: data.user }
            : { status: 'needs-username', google: data.google }
        )
      } catch {
        if (!cancelled) {
          setAuth({
            status: 'signed-out',
            error: authError
              ? 'Google sign-in failed. Please try again.'
              : 'Could not reach the server.'
          })
        }
      }
    }

    loadSession()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (auth.status !== 'signed-in') {
      setCards([])
      setCardsError(null)
      setCardsLoading(false)
      return
    }

    let cancelled = false

    async function loadCards () {
      setCardsLoading(true)
      setCardsError(null)

      try {
        const response = await fetch('/api/users/me/cards', {
          credentials: 'include'
        })

        if (!response.ok) {
          throw new Error('Cards request failed')
        }

        const data = await response.json() as { cards: PlayerCardData[] }

        if (!cancelled) {
          setCards(data.cards)
        }
      } catch {
        if (!cancelled) {
          setCardsError('Could not load your cards.')
        }
      } finally {
        if (!cancelled) {
          setCardsLoading(false)
        }
      }
    }

    loadCards()

    return () => {
      cancelled = true
    }
  }, [auth.status])

  async function handleLogout () {
    try {
      await fetch('/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
    } finally {
      setAuth({ status: 'signed-out', error: null })
      setActiveTab('home')
    }
  }

  return (
    <div className='app'>
      <div className='app__glow' aria-hidden='true' />

      <header className='topbar'>
        <a className='brand' href='/' aria-label='FM Card Game home'>
          <BrandMark className='brand__mark' />
          <span className='brand__name'>FM Card Game</span>
        </a>
        <span className='status-pill'>
          <span className='status-pill__dot' aria-hidden='true' />
          {auth.status === 'signed-in' ? auth.user.username : 'PWA base'}
        </span>
      </header>

      <main className='main'>
        {auth.status === 'signed-in'
          ? (
            <>
              {activeTab === 'home' && (
                <ProfileCard
                  google={auth.google}
                  user={auth.user}
                  onLogout={handleLogout}
                />
              )}
              {activeTab === 'cards' && (
                <CardsTab
                  cards={cards}
                  loading={cardsLoading}
                  error={cardsError}
                />
              )}
              {activeTab === 'play' && <PlayTab />}
            </>
            )
          : (
            <>
              <section className='hero' aria-labelledby='hero-title'>
                <p className='eyebrow'>From your saves to the table</p>
                <h1 id='hero-title'>
                  Build the squad.
                  <br />
                  <span>Play the cards.</span>
                </h1>
                <p className='hero__copy'>
                  A phone-first card game built around the players, stats, and
                  stories from your Football Manager saves.
                </p>
              </section>

              {auth.status === 'loading' && (
                <section className='auth-card' aria-live='polite'>
                  <p className='auth-card__copy'>Checking your session…</p>
                </section>
              )}

              {auth.status === 'signed-out' && (
                <section className='auth-card' aria-labelledby='login-title'>
                  <p className='pitch-card__label'>Sign in</p>
                  <h2 id='login-title' className='auth-card__title'>
                    Save your squad
                  </h2>
                  <p className='auth-card__copy'>
                    Continue with Google to keep your packs, shards, and progress
                    tied to your account.
                  </p>
                  {auth.error && (
                    <p className='auth-card__error' role='alert'>{auth.error}</p>
                  )}
                  <a className='google-button' href='/auth/google'>
                    <GoogleMark />
                    <span>Continue with Google</span>
                  </a>
                </section>
              )}

              {auth.status === 'needs-username' && (
                <UsernameForm
                  google={auth.google}
                  onCreated={(user) =>
                    setAuth({
                      status: 'signed-in',
                      google: auth.google,
                      user
                    })}
                  onLogout={handleLogout}
                />
              )}

              <section className='pitch-card' aria-labelledby='status-title'>
                <div className='pitch-card__head'>
                  <div className='pitch-card__crest'>
                    <BrandMark className='pitch-card__mark' />
                  </div>
                  <div>
                    <p className='pitch-card__label'>Foundation</p>
                    <h2 id='status-title' className='pitch-card__title'>
                      Ready for kick-off
                    </h2>
                  </div>
                  <span className='pitch-card__version'>v0.1</span>
                </div>

                <dl className='pitch-card__stats'>
                  <div>
                    <dt>UI</dt>
                    <dd>React 19</dd>
                  </div>
                  <div>
                    <dt>Build</dt>
                    <dd>Vite 6</dd>
                  </div>
                  <div>
                    <dt>Shell</dt>
                    <dd>Installable PWA</dd>
                  </div>
                </dl>
              </section>

              <section className='upcoming' aria-labelledby='upcoming-title'>
                <h2 id='upcoming-title' className='section-title'>
                  Next up
                </h2>
                <ol className='upcoming__list'>
                  {upcoming.map((item) => (
                    <li key={item.number} className='upcoming__item'>
                      <span className='upcoming__number' aria-hidden='true'>
                        {item.number}
                      </span>
                      <div>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </>
            )}
      </main>

      {auth.status === 'signed-in'
        ? (
          <footer className='tab-bar'>
            <nav className='tab-bar__nav' aria-label='Main navigation'>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type='button'
                  className={`tab-bar__button${activeTab === tab.id ? ' tab-bar__button--active' : ''}`}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </footer>
          )
        : (
          <footer className='footer'>
            <span className='footer__dot' aria-hidden='true' />
            Offline-ready app shell
          </footer>
          )}

    </div>
  )
}

export default App
