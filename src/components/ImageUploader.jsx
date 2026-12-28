import { useRef, useState } from 'react'
import { API } from '../config/api'

/**
 * Reusable card-image uploader (task 2714).
 *
 * Picks (or drag-and-drops) an image, validates it client-side, POSTs it to
 * /api/upload, and returns the resulting public HTTPS URL via onUploaded. When
 * a cardId is given the server also attaches the image to that card's ImageUrl
 * (owner-scoped). Shows the current/just-uploaded image as a preview so the
 * change is visible immediately.
 *
 * Reused by the card details drawer and available for the eBay Create Listing
 * flow (eBay requires public HTTPS image URLs to publish).
 */
const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif'
const MAX_BYTES = 8 * 1024 * 1024

export default function ImageUploader({ value, cardId, onUploaded, label = 'Upload image', compact = false }) {
  const [preview, setPreview] = useState(value || null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef(null)

  async function handleFile(file) {
    if (!file) return
    setError(null)
    if (!ACCEPT.split(',').includes(file.type)) {
      setError('Choose a JPG, PNG, WEBP, or GIF image.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('Image is too large (max 8 MB).')
      return
    }
    // Optimistic local preview while the upload is in flight.
    const localUrl = URL.createObjectURL(file)
    setPreview(localUrl)
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('image', file)
      if (cardId != null) fd.append('cardId', String(cardId))
      const res = await fetch(`${API.BASE}/api/upload`, { method: 'POST', body: fd })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'Upload failed.')
      setPreview(data.url)
      onUploaded?.(data.url, data)
      if (data.warning) setError(data.warning)
    } catch (e) {
      setError(e.message || 'Upload failed.')
      setPreview(value || null) // revert to the previous image
    } finally {
      setUploading(false)
      URL.revokeObjectURL(localUrl)
    }
  }

  const onDrop = e => {
    e.preventDefault()
    setDragOver(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <div className="img-uploader">
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        style={{ display: 'none' }}
        onChange={e => handleFile(e.target.files?.[0])}
      />
      <div
        className={`img-uploader-drop ${dragOver ? 'is-over' : ''} ${compact ? 'is-compact' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={preview ? 'Replace image' : label}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !uploading) { e.preventDefault(); inputRef.current?.click() } }}
        onDragOver={e => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        {preview ? (
          <img src={preview} alt="Card preview" className="img-uploader-preview" />
        ) : (
          <div className="img-uploader-empty">
            <span className="img-uploader-icon" aria-hidden="true">🖼️</span>
            <span>{label}</span>
            <small>Drag &amp; drop or click · JPG, PNG, WEBP, GIF · max 8 MB</small>
          </div>
        )}
        {uploading && <div className="img-uploader-busy" aria-live="polite">Uploading…</div>}
      </div>
      <div className="img-uploader-actions">
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {preview ? 'Replace image' : label}
        </button>
      </div>
      {error && <div className="img-uploader-error" role="alert">{error}</div>}
    </div>
  )
}
