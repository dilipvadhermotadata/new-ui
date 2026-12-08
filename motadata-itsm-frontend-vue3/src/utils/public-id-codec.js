import CryptoJS from 'crypto-js/core'
import 'crypto-js/enc-base64'
import 'crypto-js/enc-base64url'
import { getEncryptedPassword } from '@utils/password'

/**
 * Encode a numeric id into an opaque token for use in a URL path segment.
 * Same AES/ECB + shared key as password encryption, so the backend decodes it
 * with the existing UiPasswordEncryptionUtils.decrypt().
 * @param {number|string} id
 * @returns {string} base64url token
 */
export const encodePublicId = (id) =>
  CryptoJS.enc.Base64url.stringify(CryptoJS.enc.Base64.parse(getEncryptedPassword(String(id))))
