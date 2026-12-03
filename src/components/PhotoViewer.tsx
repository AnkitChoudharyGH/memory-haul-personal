import { useEffect, useRef, useState } from 'react'
import { photos } from '../photos'

export default function PhotoViewer({ initialIndex, onClose }: { initialIndex: number; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(initialIndex)
  const move = (direction: number) => setIndex(old => (old + direction + photos.length) % photos.length)

  useEffect(() => {
    const element = dialog.current
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    element?.showModal()
    return () => {
      element?.close()
      document.body.style.overflow = overflow
    }
  }, [])

  return <dialog ref={dialog} className="photo-viewer" aria-label="Full-size photo viewer" onCancel={onClose}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}
    onKeyDown={event => {
      event.stopPropagation()
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1) }
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1) }
    }}>
    <div className="viewer-layout">
      <header className="viewer-header"><span>Our little photo haul</span><button autoFocus className="btn-34" onClick={onClose}><span>Close</span></button></header>
      <div className="viewer-image"><img key={index} src={photos[index].src} alt={photos[index].alt} /></div>
      <nav className="viewer-navigation" aria-label="Full-size photo navigation">
        <button className="btn-34" onClick={() => move(-1)}><span>Back</span></button>
        <span className="counter" role="status" aria-live="polite" aria-atomic="true">Photo {index + 1} / {photos.length}</span>
        <button className="btn-34" onClick={() => move(1)}><span>Next</span></button>
      </nav>
      <p className="viewer-hint">Left / right to browse · Esc to close</p>
    </div>
  </dialog>
}
