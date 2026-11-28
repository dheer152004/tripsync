import { useEffect, useState } from 'react'
import { Download, FileText, Trash2, Upload, X } from 'lucide-react'
import {
  deleteTripDocument,
  downloadTripDocument,
  listTripDocuments,
  uploadTripDocument,
} from './tripDocumentApi'

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

function formatFileSize(fileSize) {
  if (fileSize < 1024) return `${fileSize} B`
  if (fileSize < 1024 * 1024) return `${(fileSize / 1024).toFixed(1)} KB`
  return `${(fileSize / (1024 * 1024)).toFixed(1)} MB`
}

function formatCreatedAt(date) {
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return ''
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(parsedDate)
}

export default function TripDocumentsModal({ trip, onClose }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [activeDocumentId, setActiveDocumentId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    listTripDocuments(trip.id)
      .then((data) => {
        if (!Array.isArray(data)) {
          throw new Error('The server returned an invalid documents response.')
        }
        if (active) {
          setDocuments(data)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [trip.id])

  const uploadFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('Files must be 10 MB or smaller.')
      return
    }

    setUploading(true)
    setError('')
    try {
      const uploadedDocument = await uploadTripDocument(trip.id, file)
      if (!uploadedDocument?.id || uploadedDocument.tripId !== trip.id) {
        throw new Error('The server returned an invalid uploaded document.')
      }
      setDocuments((current) => [uploadedDocument, ...current])
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setUploading(false)
    }
  }

  const downloadFile = async (document) => {
    setActiveDocumentId(document.id)
    setError('')
    try {
      await downloadTripDocument(trip.id, document)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setActiveDocumentId(null)
    }
  }

  const removeDocument = async (document) => {
    if (!window.confirm(`Delete "${document.originalFileName}" from this trip?`)) return

    setActiveDocumentId(document.id)
    setError('')
    try {
      await deleteTripDocument(trip.id, document.id)
      setDocuments((current) => current.filter((item) => item.id !== document.id))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setActiveDocumentId(null)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && !uploading && activeDocumentId === null && onClose()}
    >
      <section
        className="trip-modal documents-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-documents-title"
      >
        <div className="modal-header">
          <div>
            <p className="eyebrow">Trip files</p>
            <h2 id="trip-documents-title">{trip.title} documents</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close documents">
            <X size={20} />
          </button>
        </div>

        <div className="documents-toolbar">
          <p>PDF, images, Word documents, or text files · up to 10 MB</p>
          <label className={`primary-button document-upload ${uploading ? 'disabled' : ''}`}>
            <Upload size={16} />
            <span>{uploading ? 'Uploading…' : 'Upload file'}</span>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.doc,.docx"
              onChange={uploadFile}
              disabled={uploading}
              aria-label="Choose a trip document to upload"
            />
          </label>
        </div>

        {error && <p className="document-error" role="alert">{error}</p>}

        {loading ? (
          <p className="document-empty" role="status">Loading documents…</p>
        ) : documents.length === 0 ? (
          <div className="document-empty">
            <FileText size={28} />
            <p>No documents uploaded for this trip yet.</p>
          </div>
        ) : (
          <ul className="document-list">
            {documents.map((document) => {
              const busy = activeDocumentId === document.id
              const createdAt = formatCreatedAt(document.createdAt)
              return (
                <li className="document-item" key={document.id}>
                  <span className="document-icon"><FileText size={19} /></span>
                  <div className="document-details">
                    <strong title={document.originalFileName}>{document.originalFileName}</strong>
                    <span>
                      {formatFileSize(document.fileSize)}
                      {createdAt && ` · ${createdAt}`}
                    </span>
                  </div>
                  <div className="document-actions">
                    <button
                      type="button"
                      className="document-action"
                      onClick={() => downloadFile(document)}
                      disabled={busy || activeDocumentId !== null}
                      aria-label={`Download ${document.originalFileName}`}
                      title="Download"
                    >
                      <Download size={17} />
                    </button>
                    <button
                      type="button"
                      className="document-action delete"
                      onClick={() => removeDocument(document)}
                      disabled={busy || activeDocumentId !== null}
                      aria-label={`Delete ${document.originalFileName}`}
                      title="Delete"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
