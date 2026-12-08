import api from '@api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { useFormMethods } from '@/state/form/helpers'
import { getFormApi } from '@modules/form/form-api'
import { resolveParentModule } from '@components/workflow/helpers/asset-modules'
import Constants from '@constants'

// Fields are soft-deleted (removed=true). GET /field/{id} hides them, but the
// form's field search returns them when the query filters on `removed`.
function getRemovedFieldNamesApi(formId, ids) {
  return api
    .post(
      `/${formId}/field/search/byqual`,
      {
        qualDetails: buildFlatQualificationStructure([
          buildRelationalQualificationStructure('removed', 'equal', true, 'boolean', 'db'),
          buildRelationalQualificationStructure('id', 'in', ids.map(Number), 'long', 'db'),
        ]),
      },
      { params: { offset: 0, size: ids.length }, loader: false, notify: false }
    )
    .then(
      (data) =>
        new Map(
          (data?.objectList || []).map((field) => [
            String(field.id),
            field.displayName || field.name,
          ])
        )
    )
}

// CMDB has no form of its own; its custom fields live on the asset form.
// Service catalog rules offer request-form fields too, alongside the item's own fields.
const FORM_MODULE = {
  [Constants.CMDB]: Constants.ASSET,
  [Constants.SERVICE_CATALOG]: Constants.REQUEST,
}

// The backend labels a catalog item's own fields this way in condition options.
const ITEM_FIELD_PREFIX = 'SR - '

// scope -> { ids: Set, promise } for the batch being collected this tick
const pending = new Map()
// A removed field's name no longer changes, so found names are kept; misses and failures retry.
const resolved = new Map()

function lookupNames(formModule, itemId, ids) {
  // The module's form is usually already in the store, so this rarely costs a request.
  const { fetchForm } = useFormMethods()
  return fetchForm(formModule)
    .then((form) => (form?.id ? getRemovedFieldNamesApi(form.id, ids) : new Map()))
    .then((names) => {
      const missing = ids.filter((id) => !names.has(id))
      if (!itemId || !missing.length) return names
      return (
        getFormApi(Constants.SERVICE_CATALOG, itemId)
          .then((form) => (form?.id ? getRemovedFieldNamesApi(form.id, missing) : new Map()))
          .then((itemNames) => {
            itemNames.forEach((name, id) => names.set(id, `${ITEM_FIELD_PREFIX}${name}`))
            return names
          })
          // keep the request-form names if the item's form fails
          .catch(() => names)
      )
    })
}

/**
 * Resolves a deleted custom field's name from the module form's removed fields.
 * For a service catalog rule, pass the catalog item id as `parentId` to also search the item's form.
 * Ids requested in the same tick share one request per form, and found names are cached.
 * Resolves to undefined when it can't be found, so callers fall back to the field id.
 */
export function resolveFieldName(module, fieldId, parentId) {
  if (!module) return Promise.resolve(undefined)
  const formModule = FORM_MODULE[module] || resolveParentModule(module)
  const itemId = module === Constants.SERVICE_CATALOG && parentId ? String(parentId) : ''
  const scope = `${formModule}:${itemId}`
  const id = String(fieldId)
  const key = `${scope}:${id}`
  if (resolved.has(key)) return Promise.resolve(resolved.get(key))
  if (!pending.has(scope)) {
    const batch = { ids: new Set() }
    // runs after the current tick, once every row has added its id
    batch.promise = Promise.resolve()
      .then(() => {
        pending.delete(scope)
        return lookupNames(formModule, itemId, [...batch.ids])
      })
      .then((names) => {
        names.forEach((name, foundId) => resolved.set(`${scope}:${foundId}`, name))
        return names
      })
      .catch(() => new Map())
    pending.set(scope, batch)
  }
  const batch = pending.get(scope)
  batch.ids.add(id)
  return batch.promise.then((names) => names.get(id))
}
