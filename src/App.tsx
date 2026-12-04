import { Component, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import PhotoViewer from './components/PhotoViewer'
import BackgroundMusic from './components/BackgroundMusic'
import PhotoCarousel from './components/PhotoCarousel'
import CrystalizedBall from './components/CrystalizedBall'
import { photos } from './photos'
import './App.css'

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

export default function App() {
  const [slide, setSlide] = useState({ current: 0, previous: null as number | null, direction: 1, id: 0 })
  const [opened, setOpened] = useState(false)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)
  const [view, setView] = useState<'gallery' | 'favorites' | 'note'>('gallery')
  const [favorites, setFavorites] = useState<number[]>(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem('photo-haul-favorites') || '[]'); return Array.isArray(saved) ? saved.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < photos.length) : [] } catch { return [] }
  })
  const [storageNotice, setStorageNotice] = useState('')
  const [backgroundPaused] = useState(false)
  const captions = photos.map(photo => photo.caption)
  const titles = photos.map(photo => photo.title)
  const toggleFavorite = () => {
    const next = favorites.includes(slide.current) ? favorites.filter(i => i !== slide.current) : [...favorites, slide.current]
    setFavorites(next)
    try { localStorage.setItem('photo-haul-favorites', JSON.stringify(next)); setStorageNotice('') } catch { setStorageNotice('Saved for this visit. Browser storage is unavailable.') }
  }
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const navigate = useCallback((direction: number) => {
    setSlide(old => ({ current: (old.current + direction + photos.length) % photos.length, previous: old.current, direction, id: old.id + 1 }))
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReducedMotion(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (viewerIndex !== null || (opened && view !== 'gallery') || (event.target instanceof HTMLElement && ['INPUT', 'TEXTAREA'].includes(event.target.tagName))) return
      if (event.key === 'ArrowLeft') { event.preventDefault(); navigate(-1) }
      if (event.key === 'ArrowRight') { event.preventDefault(); navigate(1) }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [navigate, opened, view, viewerIndex])

  return <main className="app-shell">
    <div className="cosmic-background" aria-hidden="true"><SceneBoundary fallback={<div className="background-fallback" />}><CrystalizedBall preset="plasma" color="#f6a5c8" size={0.88} crackle={0.35} fill={0.65} glow={0.6} particleCount={6000} speed={0.4} interactive hoverStrength={0.35} paused={backgroundPaused || reducedMotion} /></SceneBoundary></div>
    <header className="app-header">
      {/* //<button className="wordmark" onClick={() => { setOpened(false); setView('gallery') }}>for you<span>♡</span></button> */}
      {/* <div className="header-controls"><button className="quiet-button" aria-pressed={backgroundPaused} onClick={() => setBackgroundPaused(!backgroundPaused)}>{backgroundPaused ? 'Resume background' : 'Pause background'}</button><BackgroundMusic /></div> */}
      <div className="header-controls"><BackgroundMusic /></div>
    </header>
    {!opened ? <section className="welcome">
      <p className="eyebrow">Hope you like it.</p>
      <h1 key={`title-${slide.current}`} className="photo-title-switch">{titles[slide.current]}</h1>
      <p key={`caption-${slide.current}`} className="photo-caption-switch">{captions[slide.current]}</p>
      <button className="btn-34" onClick={() => { setOpened(true); setSlide(old => ({ ...old, previous: null, id: old.id + 1 })) }}><span>Open our album</span></button>
      <PhotoCarousel active={slide.current} onChange={index => setSlide(old => ({ ...old, current: index }))} onOpen={setViewerIndex} paused={backgroundPaused || reducedMotion} />
      <p className="haul-hint">Drag or swipe to find you favourite memory.</p>
      <nav className="navigation" aria-label="Welcome photo navigation">
        <button className="btn-34" onClick={() => navigate(-1)}><span>Back</span></button>
        {/* <span className="counter" role="status" aria-live="polite" aria-atomic="true">{slide.current + 1} / {photos.length}</span> */}
        <button className="btn-34" onClick={() => navigate(1)}><span>Next</span></button>
      </nav>
      <span className="small-note">Made with love. My patola.</span>
    </section> : <>
      <nav className="tabs" aria-label="Album sections">{(['gallery', 'favorites', 'note'] as const).map(tab => <button key={tab} aria-current={view === tab ? 'page' : undefined} onClick={() => setView(tab)}>{tab === 'gallery' ? 'The album' : tab === 'favorites' ? `Favorites (${favorites.length})` : 'A little note'}</button>)}</nav>
      {view === 'gallery' ? <section className="welcome album-haul">
        <p className="eyebrow">OUR LITTLE PHOTO HAUL</p>
        <h1 key={`title-${slide.current}`} className="photo-title-switch">{titles[slide.current]}</h1>
        <p key={`caption-${slide.current}`} className="photo-caption-switch">{captions[slide.current]}</p>
        <button className="favorite-button" aria-pressed={favorites.includes(slide.current)} onClick={toggleFavorite}>{favorites.includes(slide.current) ? '♥ Saved to favorites' : '♡ Keep this favorite'}</button>
        <p className="storage-note" role="status">{storageNotice}</p>
        <PhotoCarousel active={slide.current} onChange={index => setSlide(old => ({ ...old, current: index }))} onOpen={setViewerIndex} paused={backgroundPaused || reducedMotion} />
        <p className="haul-hint">Drag or swipe to find a memory. Tap a photo to see it full-size.</p>
        <nav className="navigation" aria-label="Photo navigation">
          <button className="btn-34" onClick={() => navigate(-1)}><span>Back</span></button>
          {/* <span className="counter" role="status" aria-live="polite" aria-atomic="true"><span className="sr-only">Photo </span>{slide.current + 1} / {photos.length}</span>*/}
          <button className="btn-34" onClick={() => navigate(1)}><span>Next</span></button>
        </nav>
      </section> : view === 'favorites' ? (
        <section className="favorites-view">
          <header className="favorites-heading">
            <p className="eyebrow">THE ONES YOU LOVE</p>
            <h1>A few favorites.</h1>
            <p className="section-description">A little collection of the moments you want to hold onto.</p>
          </header>

          {favorites.length ? (
            <div className="favorite-grid">
              {favorites.map(index => (
                <article className="favorite-card" key={photos[index].src}>
                  <button
                    className="favorite-photo"
                    aria-label={`Return to ${titles[index]} in the album`}
                    onClick={() => {
                      setView('gallery')
                      setSlide(old => ({
                        current: index,
                        previous: null,
                        direction: 1,
                        id: old.id + 1,
                      }))
                    }}
                  >
                    <div className="favorite-image-wrap">
                      <img src={photos[index].src} alt={photos[index].alt} loading="lazy" />
                      <span className="favorite-heart" aria-hidden="true">♥</span>
                    </div>
                    <span className="favorite-title">{titles[index]}</span>
                    <p className="favorite-caption">{captions[index]}</p>
                  </button>
                  <button
                    className="quiet-button remove-favorite"
                    aria-label={`Remove ${titles[index]} from favorites`}
                    onClick={() => {
                      const next = favorites.filter(saved => saved !== index)
                      setFavorites(next)
                      try {
                        localStorage.setItem('photo-haul-favorites', JSON.stringify(next))
                      } catch {
                        setStorageNotice('Changes apply to this visit only.')
                      }
                    }}
                  >
                    Remove favorite
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-heart" aria-hidden="true">♡</span>
              <h2>Your favorite moments belong here.</h2>
              <p>Tap the heart on any photo to save it on this browser.</p>
              <button className="btn-34" onClick={() => setView('gallery')}>
                <span>Explore the album</span>
              </button>
            </div>
          )}
          <p className="storage-note" role="status">{storageNotice}</p>
        </section>
      ) : (
        <section className="letter">
          <div className="letter-topline">
            <p className="eyebrow">Before we finish this, there is one small note for you my baby</p>
            <span className="letter-seal" aria-hidden="true">♡</span>
          </div>
          <h1>Babyyy,</h1>
          <div className="letter-body">
            <p>
              Hope you liked it. I mean its very simple but I wanted to make something for you. Something that might you feel nice. I know I am might do alot of bad things at times. But i just want you to know that I really love you alot and Honestly You mean the world to me. Thank you baby So much for saying Yes on that day when I asked you to be my girlfriend. You are my best part and you always will be.
            </p>
            <p>
              Note: This is a small token of my love for you.
            </p>
          </div>
          <p className="signature">Always, with love.</p>
          <div className="letter-bottomline">
            <span className="letter-keepsake">Note. I love you babyy so muchhh.</span>
            <button className="btn-34" onClick={() => setView('gallery')}>
              <span>Click to view gallery</span>
            </button>
          </div>
        </section>
      )}
      <footer>For you, with all my love <span>♡</span></footer>
    </>}
    {viewerIndex !== null && <PhotoViewer initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />}
  </main>
}
