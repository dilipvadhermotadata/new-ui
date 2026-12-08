import api from '@api'

// AIDEV-NOTE: Created for chat file download functionality - 2025-01-24
// Provides file download capabilities for chat attachments

/**
 * Download a file by ID
 * @param {string} fileId - The file ID to download
 * @param {string} fileName - The name to save the file as
 * @returns {Promise<void>}
 */
export async function downloadFileApi(fileId, fileName) {
  try {
    // Get file data from API
    const response = await api.get(`/file/download/${fileId}`, {
      responseType: 'blob',
      notify: false,
    })

    // Create blob URL
    const blob = new Blob([response.data], {
      type: response.headers['content-type'] || 'application/octet-stream',
    })
    const url = window.URL.createObjectURL(blob)

    // Create download link
    const link = document.createElement('a')
    link.href = url
    link.download = fileName || `file_${fileId}`

    // Trigger download
    document.body.appendChild(link)
    link.click()

    // Cleanup
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Failed to download file:', error)
    throw error
  }
}

/**
 * Download a file from URL
 * @param {string} url - The file URL
 * @param {string} fileName - The name to save the file as
 */
export function downloadFromUrl(url, fileName) {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || 'download'
  link.target = '_blank'

  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

/**
 * Serialize rows to RFC 4180 CSV. Rows are arrays of cell values.
 */
export function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const value = cell === null || cell === undefined ? '' : String(cell)
          return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
        })
        .join(',')
    )
    .join('\r\n')
}

/**
 * Build the export file in memory. Callers hand the blob to file-saver, which
 * is how every other export in the app saves its file.
 */
export async function buildExportBlob(rows, format) {
  if (format === 'excel') {
    // loaded on demand so jszip stays out of the main bundle
    const { buildXlsxBlob } = await import('./xlsx')
    return buildXlsxBlob(rows)
  }
  // BOM so Excel reads UTF-8 (non-ASCII values) correctly
  return new Blob(['\uFEFF' + toCsv(rows)], { type: 'text/csv;charset=utf-8;' })
}

/**
 * Generate and dispatch a click event on a download link.
 * Kept here because the old ./fn module was removed.
 */
export function downloadLinkGenerator(url, fileName) {
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', fileName)

  const event = document.createEvent('MouseEvents')
  event.initMouseEvent(
    'click',
    true,
    true,
    window,
    1,
    0,
    0,
    0,
    0,
    false,
    false,
    false,
    false,
    0,
    null
  )

  link.dispatchEvent(event)
}
