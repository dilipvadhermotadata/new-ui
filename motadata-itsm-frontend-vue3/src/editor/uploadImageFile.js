import api from '@/api'
import { isPortalLogin } from '@/utils/auth'
import { portalOrPublicPrefix } from '@/utils/portal-path'

function uploadPathPrefix() {
  if (!isPortalLogin()) {
    return ''
  }
  return portalOrPublicPrefix()
}

/**
 * Uploads an image file for use in the rich editor (paste/drop).
 * Uses the same endpoint as FlotoAttachment so images get refFileName for renderImage.
 * @param {File} file - Image file to upload
 * @returns {Promise<{ refFileName: string, realName: string, id: string }>}
 */
export function uploadImageFile(file) {
  console.log('uploadImageFile', file)
  const formData = new FormData()
  formData.append('file', file, file?.name)

  return api
    .post(`${uploadPathPrefix()}/upload/file?validate=false`, formData, {
      notify: false,
      loader: false,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      transformRequest: [(data) => data],
    })
    .then((responseData) => ({
      realName: responseData.realName || file.name,
      refFileName: responseData.refFileName,
      id: responseData.id,
      response: responseData,
    }))
    .catch((error) => {
      console.error('Editor image upload failed:', error)
      throw error
    })
}
