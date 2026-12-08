import { isLoggedIn, isPortalLogin } from '@utils/auth'

// Kept apart from auth.js so specs that mock '@utils/auth' with only isPortalLogin keep working.
export function portalPrefix() {
  return isPortalLogin() ? '/cportal' : ''
}

// Variants for call sites whose URL template supplies its own slash placement.
export function portalSegment() {
  return isPortalLogin() ? 'cportal/' : ''
}

export function portalDir() {
  return isPortalLogin() ? '/cportal/' : ''
}

// Two-way: logged in -> /cportal, otherwise /public. For endpoints that exist only on those two paths.
export function portalOrPublicPrefix() {
  return isLoggedIn() ? '/cportal' : '/public'
}

export function portalUrl(adminPath, portalPath) {
  return isPortalLogin() ? portalPath : adminPath
}

// Three-way: /cportal for a logged-in requester, /public for guests or isPublic calls, '' for technicians.
// isPortalLogin() is also true for a logged-out visitor (loginType defaults to support-portal).
export function portalPublicOrAdminPrefix(isPublic) {
  if (isLoggedIn() && isPortalLogin()) {
    return '/cportal'
  }
  return isPublic || isPortalLogin() ? '/public' : ''
}
