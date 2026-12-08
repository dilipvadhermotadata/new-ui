import { token, publicToken, isLoggedIn } from '@utils/auth'
import api from '@api'
import { useToasts } from '@ui/services/toast'
import { useNotifications } from '@/composables/useNotifications'
import { getRootPluaralTranslator } from '@utils/get-module-translator'
import { showFileGenerationNotification } from '@utils/notification-helpers'
const __rootTc = getRootPluaralTranslator()
const { infoNotification } = useNotifications()
const { errorToast } = useToasts()
export function attachmentDownloadApi(url, clientFileName, blobOnly = false, config = {}) {
  return api
    .get(url, {
      ...config,
      timeout: 0,
      responseType: 'blob',
      isResponseHeader: true,
      notify: false,
    })
    .then(({ data, fileName }) => {
      if (blobOnly) {
        return data
      }
      return import('file-saver').then((FS) => {
        return FS.saveAs(data, fileName || clientFileName)
      })
    })
    .catch((error) => {
      if ((error.response || {}).status === 429) {
        return errorToast(__rootTc('too_many_download_process_requests'))
      }
      if ((error.response || {}).status === 500) {
        const reader = new Response(error.response.data).text()
        return reader.then((d) => {
          const message = JSON.parse(d).userMessage
          return errorToast(message)
        })
      }
    })
}

export function buildImageUrlFromRefFileName(refFileName) {
  return `/api/public/renderImage/${refFileName}`
}

export function buildGenericImageUrlFromRefFileName(refFileName) {
  return `/api/public/download/file/${refFileName}?isViewOnly=true&mid=${
    isLoggedIn() ? token() : publicToken()
  }`
}
// export function buildImageUrlFromRefFileName(refFileName) {
//   return `/api/public/download/file/${refFileName}`
// }

/**
 * "674 KB", "2.4 MB" — at most one decimal, matching the detail redesign's
 * attachment meta line. `bytesToSize` always pads to two ("2.40 MB").
 */
export function formatAttachmentSize(value) {
  const v = Number(value)
  if (!v || isNaN(v) || v < 0) return ''
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = Math.max(0, Math.min(Math.floor(Math.log(v) / Math.log(1024)), units.length - 1))
  let n = Number((v / Math.pow(1024, i)).toFixed(1))
  // Rounding can reach 1024 ("1024 KB" for 1048575 B) — carry into the next unit.
  if (n >= 1024 && i < units.length - 1) {
    i += 1
    n = Number((n / 1024).toFixed(1))
  }
  return `${n} ${units[i]}`
}

export function transformAttachment(attachment, hasToken = true, isPortalLogin = false) {
  return {
    uid: attachment.refFileName,
    name: attachment.realName,
    realName: attachment.realName,
    refFileName: attachment.refFileName,
    // Response-only fields: size is 0 and uploadedBy (a display name) absent
    // for files not yet saved, so the chip's meta line hides them.
    size: attachment.size,
    uploadedBy: attachment.uploadedBy,
    status: 'done',
    downloadApi: hasToken
      ? isPortalLogin
        ? `/cportal/download/file/${attachment.refFileName}`
        : `/download/file/${attachment.refFileName}`
      : `/public/download/file/${attachment.refFileName}`,
    previewApi: hasToken
      ? isPortalLogin
        ? `/cportal/download/file/${attachment.refFileName}?isViewOnly=true`
        : `/download/file/${attachment.refFileName}?isViewOnly=true`
      : `/public/download/file/${attachment.refFileName}?isViewOnly=true`,
    url: hasToken
      ? isPortalLogin
        ? `/api/cportal/download/file/${attachment.refFileName}?mid=`
        : `/api/download/file/${attachment.refFileName}?mid=`
      : `/api/public/download/file/${attachment.refFileName}?mid=`,
    previewUrl: hasToken
      ? isPortalLogin
        ? `/api/cportal/download/file/${attachment.refFileName}?isViewOnly=true&mid=`
        : `/api/download/file/${attachment.refFileName}?isViewOnly=true&mid=`
      : `/api/public/download/file/${attachment.refFileName}?isViewOnly=true&mid=`,
  }
}

export function transformAttachmentForServer(data) {
  return {
    refFileName: data.refFileName,
    realName: data.realName,
  }
}

export function attachmentFileGenerationApi(url, clientFileName, blobOnly = false, config = {}) {
  return api
    .get(url, {
      ...config,
      notify: false,
    })
    .then((data) => {
      showFileGenerationNotification(
        infoNotification,
        `${__rootTc('file_generation_iniated')}`,
        data,
        {
          referenceId: __rootTc('reference_id'),
          copy: __rootTc('copy'),
          copied: __rootTc('copied'),
        },
        'info-notification'
      )
      return data
    })
    .catch((error) => {
      if ((error.response || {}).status === 429) {
        return errorToast(__rootTc('too_many_download_process_requests'))
      }
      if ((error.response || {}).status === 500) {
        const data = error.response.data
        if (data instanceof Blob) {
          const reader = new Response(data).text()
          return reader.then((d) => {
            const message = JSON.parse(d).userMessage
            return errorToast(message)
          })
        }
        return errorToast((data || {}).userMessage)
      }
    })
}
