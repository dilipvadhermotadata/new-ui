import { getRequestersApi } from '@modules/users/users-api'
import { isLoggedIn } from '@utils/auth'
import Constants from '@constants'

/**
 * Form-rule "Set Value → Requester" stores the requester id (the action config picker
 * is id-valued), but the REQUEST payload needs the requester logon NAME in `requester`
 * plus the id in `requesterId` — the same shape a manual requester selection writes.
 * Without this the server receives an id-shaped `requester` with no `requesterId`
 * change and silently ignores the rule. (Bug 41973)
 *
 * Returns the override to merge into the submit payload, or null when it does not apply
 * (non-REQUEST module, no requester Set Value, non-id value, or the target requester
 * cannot be resolved — in which case the caller keeps its existing behaviour).
 *
 * Guests (not logged in) skip the lookup: the caller drops the rule's id and the email
 * they typed stays as the requester.
 */
export async function resolveRequesterSetValue(moduleName, fieldRulesState, requesterDetails = {}) {
  if (moduleName !== Constants.REQUEST) return null
  if (!isLoggedIn()) return null
  const state = (fieldRulesState || {}).requester
  if (!state || !('setValue' in state)) return null
  const raw = state.setValue
  const id = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : raw
  if (typeof id !== 'number' || !id) return null
  // Fast path: the Set Value target is the requester already loaded for the rule
  // condition (e.g. portal self-select) — reuse its name, skip the network lookup.
  if (requesterDetails && requesterDetails.id === id && requesterDetails.name) {
    return { requesterId: id, requester: requesterDetails.name }
  }
  try {
    const { items = [] } = await getRequestersApi(false, { ids: [id] })
    const requester = items[0]
    if (!requester || !requester.name) return null
    return { requesterId: id, requester: requester.name }
  } catch (e) {
    return null
  }
}

/**
 * Shared submit gate for the "Set Value → Requester" action, used identically by the
 * create (form-consumer.vue) and edit (ticket-form-edit.vue) paths. Mutates
 * `overridedFieldValue` in place:
 *
 *  - Portal requester without on-behalf permission: the requester field is disabled and
 *    the backend rejects a reassignment ("not allowed to perform"), so drop the rule's
 *    requester change and keep the current requester.
 *  - Otherwise resolve the id → name+requesterId and merge it. When a REQUEST id-lookup
 *    fails (403 / id not found), drop the loop-computed id/0 so a failed lookup never
 *    emits a numeric `requester`. Non-REQUEST modules and already-name values are left
 *    untouched — resolveRequesterSetValue declines them and the loop value stands. (Bug 41973)
 */
export async function applyRequesterSetValueOverride({
  moduleName,
  fieldRulesState,
  requesterDetails,
  overridedFieldValue,
  isPortalLogin,
  allowRequesterOnBehalf,
}) {
  const state = (fieldRulesState || {}).requester
  if (!state || !('setValue' in state)) return
  const raw = state.setValue
  const isIdValue = typeof raw === 'number' || (typeof raw === 'string' && /^\d+$/.test(raw))
  // Guest forms (request + service request) take a typed email; an id here is rejected
  // as "Requester Email is required" (Bug 50410). Keep the typed email.
  if (!isLoggedIn() && isIdValue) {
    delete overridedFieldValue.requester
    return
  }
  if (isPortalLogin && !allowRequesterOnBehalf) {
    delete overridedFieldValue.requester
    return
  }
  const override = await resolveRequesterSetValue(moduleName, fieldRulesState, requesterDetails)
  if (override) {
    Object.assign(overridedFieldValue, override)
    return
  }
  // A null override means resolveRequesterSetValue declined (non-REQUEST / already-a-name
  // → keep the loop value) OR a REQUEST id-lookup failed. Only the latter must drop the
  // bug-shaped numeric `requester`; scope the delete to that case so unrelated modules keep
  // their value exactly as master did.
  const attemptedRequestIdLookup = moduleName === Constants.REQUEST && isIdValue
  if (attemptedRequestIdLookup) {
    delete overridedFieldValue.requester
  }
}
