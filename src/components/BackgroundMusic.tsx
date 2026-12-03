import { useEffect, useRef, useState } from 'react'
import { readMusicMuted, saveMusicMuted } from '../lib/musicPreferences'

// Keep the supplied song local; an environment variable can override it.
const audioSource = (import.meta.env.VITE_BACKGROUND_AUDIO_URL as string | undefined) || `${import.meta.env.BASE_URL}audio/zehnaseeb.mp3`

// A one-minute highlight for the album. Adjust these timestamps in seconds.
const START_TIME = 30 // 0:30
const END_TIME = 90 // 1:30

export default function BackgroundMusic() {
  const audio = useRef<HTMLAudioElement>(null)
  const mutedPreference = useRef(false)
  const [muted, setMuted] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [playbackBlocked, setPlaybackBlocked] = useState(false)
  const [saveNotice, setSaveNotice] = useState('')
  const available = Boolean(audioSource) && !failed

  useEffect(() => {
    let cancelled = false
    // Wait for the saved preference before allowing any audible playback.
    void readMusicMuted().catch(() => false).then(saved => {
      if (cancelled) return
      mutedPreference.current = saved
      setMuted(saved)
      if (audio.current) { audio.current.muted = saved; audio.current.volume = 0.15 }
      setReady(true)
    })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    const player = audio.current
    if (!player || !audioSource || !ready) return
    player.volume = 0.15
    const tryPlay = () => {
      if (mutedPreference.current) return
      player.muted = false
      // Autoplay rejection must never overwrite the visitor's saved preference.
      void player.play().then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true))
    }
    const start = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-music-control]')) return
      if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return
      tryPlay()
    }
    tryPlay()
    window.addEventListener('click', start)
    window.addEventListener('keydown', start)
    return () => {
      window.removeEventListener('click', start)
      window.removeEventListener('keydown', start)
      player.pause()
    }
  }, [ready])

  const toggle = () => {
    const player = audio.current
    if (!player || !available || !ready) return
    const next = !mutedPreference.current
    mutedPreference.current = next
    player.muted = next
    setMuted(next)
    if (!next) {
      player.volume = 0.15
      void player.play().then(() => setPlaybackBlocked(false)).catch(() => setPlaybackBlocked(true))
    }
    void saveMusicMuted(next)
      .then(() => setSaveNotice(''))
      .catch(() => setSaveNotice('Music preference applies to this visit only; browser storage is unavailable.'))
  }
  const label = !available ? 'Music unavailable' : !ready ? 'Loading music preference' : muted ? 'Unmute music' : 'Mute music'

  return <>
    {audioSource && <audio
      ref={audio}
      src={audioSource}
      muted={!ready || muted}
      autoPlay={ready && !muted}
      loop
      preload="metadata"
      onLoadedMetadata={event => {
        const player = event.currentTarget
        player.currentTime = player.duration > START_TIME ? START_TIME : 0
      }}
      onTimeUpdate={event => {
        const player = event.currentTarget
        if (player.currentTime >= Math.min(END_TIME, player.duration)) {
          player.currentTime = player.duration > START_TIME ? START_TIME : 0
        }
      }}
      onPlaying={() => setPlaybackBlocked(false)}
      onError={() => setFailed(true)}
    />}
    <button className="music-icon-button" data-music-control type="button" aria-label={label} title={label} aria-pressed={ready && !muted} disabled={!available || !ready} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        {muted ? <><path d="m16 9 6 6M22 9l-6 6" /></> : <><path d="M15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14" /></>}
      </svg>
    </button>
    <span className="sr-only" role="status">{saveNotice || (playbackBlocked && !muted ? 'Music is enabled. Click or tap the page to allow playback.' : '')}</span>
  </>
}
