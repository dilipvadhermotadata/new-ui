// Tree-shaken crypto-js: pull only AES + ECB + Pkcs7 + Utf8/Base64 instead of the
// full library (~229 KB on the boot path). Output verified byte-identical; each
// submodule attaches to the shared CryptoJS singleton.
import CryptoJS from 'crypto-js/core'
import 'crypto-js/enc-utf8'
import 'crypto-js/aes'
import 'crypto-js/mode-ecb'
import 'crypto-js/pad-pkcs7'
import 'crypto-js/enc-base64'
const secretKey = import.meta.env.VITE_ENCRYPTION_KEY || ''
const isEnabled = true
export const getEncryptedPassword = (value) => {
  if (isEnabled) {
    return CryptoJS.AES.encrypt(
      CryptoJS.enc.Utf8.parse(value),
      CryptoJS.enc.Utf8.parse(secretKey),
      { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
    ).toString()
  }
  return value
}

export const encryptLoginPassword = (password, challengeToken) => {
  const encrypted = CryptoJS.AES.encrypt(
    CryptoJS.enc.Utf8.parse(password),
    CryptoJS.enc.Utf8.parse(challengeToken),
    { mode: CryptoJS.mode.ECB, padding: CryptoJS.pad.Pkcs7 }
  ).toString()
  return btoa(challengeToken + encrypted)
}
export const getDecryptedPassword = (ciphertext) => {
  if (isEnabled && ciphertext) {
    const bytes = CryptoJS.AES.decrypt(ciphertext, CryptoJS.enc.Utf8.parse(secretKey), {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7,
    })
    const originalText = bytes.toString(CryptoJS.enc.Utf8)
    return originalText
  }
  return ciphertext
}

// Unwraps a backend EncryptedRest ({ data: base64 AES/ECB ciphertext of the rest JSON }).
// Plain payloads pass through, so endpoints can switch to EncryptedRest independently.
export const decryptResponse = (payload) => {
  if (!payload || typeof payload.data !== 'string') {
    return payload
  }
  return JSON.parse(getDecryptedPassword(payload.data))
}
