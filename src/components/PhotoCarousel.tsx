import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import { photos } from '../photos'

const total = photos.length
const loopedPhotos = Array.from({ length: 3 }, () => photos).flat()
const logicalIndex = (index: number) => ((index % total) + total) % total

export default function PhotoCarousel({ active, onChange, onOpen, paused }: {
  active: number; onChange: (index: number) => void; onOpen: (index: number) => void; paused: boolean
}) {
  const track = useRef<HTMLDivElement>(null)
  const lastReported = useRef(-1)
  const frame = useRef(0)
  const settleTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const initialized = useRef(false)
  const drag = useRef({ start: 0, scroll: 0, pointer: -1, moved: false })
  const suppressedClick = useRef(false)
  const nearest = () => {
    const element = track.current
    if (!element) return 0
    const center = element.scrollLeft + element.clientWidth / 2
    let closest = 0
    let distance = Infinity
    Array.from(element.children).forEach((child, i) => {
      const card = child as HTMLElement
      const d = Math.abs(card.offsetLeft + card.offsetWidth / 2 - center)
      if (d < distance) { closest = i; distance = d }
    })
    return closest
  }
  const centerPhoto = (index: number, behavior: ScrollBehavior) => {
    const element = track.current
    const card = element?.children[index] as HTMLElement | undefined
    if (element && card) element.scrollTo({ left: card.offsetLeft + card.offsetWidth / 2 - element.clientWidth / 2, behavior })
  }

  useEffect(() => {
    if (lastReported.current === active) return
    lastReported.current = active
    const physical = nearest()
    const target = initialized.current
      ? [active, total + active, total * 2 + active].reduce((best, candidate) => Math.abs(candidate - physical) < Math.abs(best - physical) ? candidate : best)
      : total + active
    initialized.current = true
    centerPhoto(target, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth')
  }, [active])

  useEffect(() => {
    const element = track.current
    if (!element) return
    const observer = new ResizeObserver(() => centerPhoto(total + Math.max(0, lastReported.current), 'instant'))
    observer.observe(element)
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); clearTimeout(settleTimer.current) }
  }, [])

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (drag.current.pointer !== event.pointerId) return
    const moved = drag.current.moved
    drag.current.pointer = -1
    event.currentTarget.classList.remove('is-dragging')
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
    if (moved) centerPhoto(nearest(), window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth')
  }

  return <div className={`haul-carousel${paused ? ' carousel-paused' : ''}`}>
    <div className="carousel-track" ref={track} role="region" aria-roledescription="carousel" aria-label="Photo haul. Swipe or drag to browse."
      onScroll={() => {
        cancelAnimationFrame(frame.current)
        frame.current = requestAnimationFrame(() => {
          const index = logicalIndex(nearest())
          if (index !== lastReported.current) { lastReported.current = index; onChange(index) }
        })
        clearTimeout(settleTimer.current)
        settleTimer.current = setTimeout(() => {
          if (drag.current.pointer !== -1) return
          const physical = nearest()
          // Move to the identical middle copy only once scrolling has settled.
          // Neighbors look identical, so this reset is invisible to the visitor.
          if (physical < total || physical >= total * 2) centerPhoto(total + logicalIndex(physical), 'instant')
        }, 160)
      }}
      onPointerDown={event => {
        suppressedClick.current = false
        if (event.pointerType !== 'mouse' || event.button !== 0) return
        drag.current = { start: event.clientX, scroll: event.currentTarget.scrollLeft, pointer: event.pointerId, moved: false }
      }}
      onPointerMove={event => {
        if (drag.current.pointer !== event.pointerId) return
        const delta = event.clientX - drag.current.start
        if (Math.abs(delta) > 6 && !drag.current.moved) {
          drag.current.moved = true
          suppressedClick.current = true
          event.currentTarget.setPointerCapture(event.pointerId)
          event.currentTarget.classList.add('is-dragging')
        }
        if (drag.current.moved) { event.preventDefault(); event.currentTarget.scrollLeft = drag.current.scroll - delta }
      }}
      onPointerUp={finishDrag} onPointerCancel={finishDrag}
      onClickCapture={event => { if (suppressedClick.current) { event.preventDefault(); event.stopPropagation() } }}
      onDragStart={event => event.preventDefault()}>
      {loopedPhotos.map((photo, physical) => {
        const index = logicalIndex(physical)
        const copy = Math.floor(physical / total)
        return <div className={`carousel-slide${index === active ? ' is-centered' : ''}`} key={`${copy}-${photo.src}`} aria-hidden={copy !== 1 ? true : undefined} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${photos.length}`}>
        <button className="carousel-photo" tabIndex={copy === 1 ? 0 : -1} aria-label={`Open full-size photo: ${photo.title}`} aria-current={index === active ? 'true' : undefined}
          onFocus={event => { if (event.currentTarget.matches(':focus-visible') && drag.current.pointer === -1) { lastReported.current = index; onChange(index); centerPhoto(physical, 'instant') } }}
          onClick={() => { lastReported.current = index; onChange(index); onOpen(index) }}>
          <span className="polaroid"><img src={photo.src} alt={photo.alt} draggable={false} loading={index < 4 ? 'eager' : 'lazy'} decoding="async" /><span className="polaroid-caption">{photo.title} <span aria-hidden="true">♡</span></span></span>
        </button>
      </div>})}
    </div>
  </div>
}
