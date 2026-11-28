import { apiRequest, getToken } from '../api/api'

const documentsPath = (tripId) => `/api/trips/${tripId}/documents`

export function listTripDocuments(tripId) {
  return apiRequest(documentsPath(tripId))
}

export function uploadTripDocument(tripId, file) {
  const formData = new FormData()
  formData.append('file', file)

  return apiRequest(documentsPath(tripId), {
    method: 'POST',
    body: formData,
  })
}

export function deleteTripDocument(tripId, documentId) {
  return apiRequest(`${documentsPath(tripId)}/${documentId}`, {
    method: 'DELETE',
  })
}

export async function downloadTripDocument(tripId, document) {
  const token = getToken()
  const response = await fetch(
    `${documentsPath(tripId)}/${document.id}/download`,
    { headers: token ? { Authorization: `Bearer ${token}` } : {} },
  )

  if (!response.ok) {
    const body = await response.text()
    let message
    try {
      const data = body ? JSON.parse(body) : null
      message = data?.message || data?.detail || data?.title || body
    } catch {
      message = body
    }
    throw new Error(message || `Download failed (${response.status})`)
  }

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = window.document.createElement('a')
  link.href = objectUrl
  link.download = getDownloadFilename(
    response.headers.get('Content-Disposition'),
    document.originalFileName || 'document',
  )
  window.document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
}

function getDownloadFilename(contentDisposition, fallback) {
  if (!contentDisposition) return fallback

  const encodedName = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1]
  if (encodedName) {
    try {
      return decodeURIComponent(encodedName.replace(/^"|"$/g, ''))
    } catch {
      return fallback
    }
  }

  return contentDisposition.match(/filename="?([^";]+)"?/i)?.[1] || fallback
}
