import { BrandMark } from './components/BrandMark.tsx'
import './App.css'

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

function App () {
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
          PWA base
        </span>
      </header>

      <main className='main'>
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
      </main>

      <footer className='footer'>
        <span className='footer__dot' aria-hidden='true' />
        Offline-ready app shell
      </footer>
    </div>
  )
}

export default App
