export async function generateFingerprint() {
  const fingerprintComponents = [
    navigator.platform, // Operating System
    screen.colorDepth, // Color Depth
    new Date().getTimezoneOffset(), // Timezone Offset
    navigator.language, // Language
    navigator.languages, // Languages List
    !!window.sessionStorage, // Support for Session Storage
    !!window.localStorage, // Support for Local Storage
    !!window.indexedDB, // Support for IndexedDB
    !!window.WebGLRenderingContext, // Support for WebGL
    getWebGLFingerprint(), // WebGL Fingerprinting
  ]

  const fingerprintString = fingerprintComponents.join('###')
  const fingerprintHash = hashString(fingerprintString)
  window.fingerprint = fingerprintHash
  return fingerprintHash
}

function getWebGLFingerprint() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl')

  if (!gl) {
    return 'no-webgl'
  }

  const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
  const vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL)

  return `${renderer}###${vendor}`
}

function hashString(str) {
  // Combined djb2 and sdbm hash algorithms for better distribution
  let hash1 = 5381 // djb2 initial value
  let hash2 = 0 // sdbm initial value

  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i)
    // djb2 algorithm
    hash1 = (hash1 << 5) + hash1 + char
    // sdbm algorithm
    hash2 = char + (hash2 << 6) + (hash2 << 16) - hash2
  }

  // Combine both hashes and convert to positive 32-bit integer
  const combinedHash = Math.abs((hash1 & 0x7fffffff) ^ (hash2 & 0x7fffffff))

  // Convert to hexadecimal string (64-bit representation)
  return combinedHash.toString(16).padStart(16, '0')
}
