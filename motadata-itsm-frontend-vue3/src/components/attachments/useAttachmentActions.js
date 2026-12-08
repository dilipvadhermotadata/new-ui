import { ref } from 'vue'
import { attachmentDownloadApi } from '@/data/attachment'
import { useAuthComputed } from '@/state/auth/helpers'

/**
 * Shared download / preview plumbing for the detail redesign's two attachment
 * surfaces (sidebar rows, description chips).
 */
export function useAttachmentActions() {
  const { accessToken } = useAuthComputed()
  const downloading = ref({})

  // transformAttachment leaves url/previewUrl ending in `mid=` for the caller to
  // complete — without the token the browser gets a 401 on the raw link.
  const withToken = (url) =>
    url && url.endsWith('mid=') ? `${url}${accessToken.value || ''}` : url

  const previewUrlFor = (file) => withToken(file?.previewUrl)
  const urlFor = (file) => withToken(file?.url)

  const isDownloading = (file) => Boolean(downloading.value[file?.refFileName])

  function download(file) {
    if (!file?.downloadApi || isDownloading(file)) return Promise.resolve()
    downloading.value = { ...downloading.value, [file.refFileName]: true }
    return attachmentDownloadApi(file.downloadApi, file.realName).finally(() => {
      downloading.value = { ...downloading.value, [file.refFileName]: false }
    })
  }

  return { previewUrlFor, urlFor, download, isDownloading }
}
