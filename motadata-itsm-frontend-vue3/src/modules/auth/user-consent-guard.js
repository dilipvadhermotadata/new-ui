import { getUserConsentApi } from '@modules/organization/privacy-setting-api'

/**
 * Pure decision: given a user and the already-resolved consent setting, decide
 * whether the user-consent screen must be shown. No side effects, no fetching —
 * this is the single source of truth shared by the login handlers (via
 * {@link isUserConsentRequired}) and the `App.vue` user watcher.
 *
 * @param {object} loggedInUser - the user returned by authStore.refreshUser()
 * @param {object} consent - the consent setting from getUserConsentApi()
 * @returns {boolean} true when the consent screen must be shown
 */
export function shouldShowUserConsent(loggedInUser, consent) {
  if (!loggedInUser || !consent || !consent.enabled) {
    return false
  }

  const acceptedTime = loggedInUser.consentAcceptedTime

  // User has never accepted consent
  if (!acceptedTime || acceptedTime === 0) {
    return true
  }

  // Policy was updated since last acceptance and re-consent is enforced
  if (
    consent.enforceConsentOnUpdate &&
    consent.consentPolicyLastUpdatedOn &&
    acceptedTime < consent.consentPolicyLastUpdatedOn
  ) {
    return true
  }

  return false
}

/**
 * Decides whether a freshly logged-in user must view the user-consent screen
 * before entering the app, fetching the consent setting first.
 *
 * In Vue 2 consent was owned solely by the `user` watcher in app.vue; the
 * login handlers also redirected to the dashboard, but the watcher's consent
 * redirect happened to fire last (next-tick) and therefore won. In Vue 3 the
 * watcher flushes the instant `user` is mutated — before the login handler's
 * dashboard redirect — so the dashboard redirect wins and the consent screen
 * only flashes. Calling this in the login handlers, before their own redirect,
 * makes the consent gate deterministic instead of relying on watcher timing,
 * reproducing the Vue 2 behaviour. The decision itself lives in
 * {@link shouldShowUserConsent} so the watcher and the handlers stay in sync.
 *
 * @param {object} loggedInUser - the user returned by authStore.refreshUser()
 * @returns {Promise<boolean>} true when the consent screen must be shown
 */
export async function isUserConsentRequired(loggedInUser) {
  try {
    const consent = await getUserConsentApi()
    return shouldShowUserConsent(loggedInUser, consent)
  } catch (error) {
    // Don't block login if the consent setting can't be fetched
    return false
  }
}
