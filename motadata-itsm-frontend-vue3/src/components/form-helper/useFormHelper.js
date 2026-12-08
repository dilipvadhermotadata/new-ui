import { ref, unref } from 'vue'
import { getCurrentUser } from '@/utils/auth'
import api from '@api'
import UniqBy from 'lodash/uniqBy'
import Bus from '@utils/emitter'
import { useFormComputed } from '@/state/form/helpers'
import { flattenFields } from '@data/form'

export function useFormHelper({ readOnly = false } = {}) {
  // Reactive state
  const form = ref(null)
  const isFormAborted = ref(false)
  const formAbortMessage = ref(null)
  const users = ref([])
  const excludedPayloadKeys = ref([])

  // A read-only helper backs a disabled view where no form is ever bound: scripts may
  // read fields and relabel options there. Anything that alters the form itself — values,
  // editability, field/option visibility — still needs a bound form.
  const canRelabel = () => Boolean(form.value) || Boolean(unref(readOnly))

  // Methods
  const getValue = async (field) => {
    if (canRelabel()) {
      return new Promise((resolve) => {
        const timer = setTimeout(() => {
          // timeout fallback, also detach listener if still attached
          try {
            if (offListener) Bus.off('form:helper:get:value:response', offListener)
          } catch (e) {
            // noop
          }
          resolve(null)
        }, 1500)
        // mitt doesn't support $once; emulate with on + off
        const offListener = (value) => {
          try {
            Bus.off('form:helper:get:value:response', offListener)
          } catch (e) {
            // ignore if not present
          }
          clearTimeout(timer)
          resolve(value)
        }
        Bus.on('form:helper:get:value:response', offListener)
        Bus.emit('form:helper:get:value', { field })
      })
    }
    return Promise.resolve(null)
  }

  const getUser = (id) => {
    if (canRelabel() && (users.value || []).length) {
      return users.value.find((r) => r.id === id) || {}
    }
  }

  const setValue = (field, value) => {
    if (form.value) {
      Bus.emit('form:helper:set:value', { field, value })
    }
  }

  const clearValue = (field) => {
    if (form.value) {
      Bus.emit('form:helper:clear:value', { field })
    }
  }

  // options: string[] (value === label) or { value, text }[] to localize the
  // label while keeping a stable value for the payload.
  const setOptions = (field, options) => {
    if (canRelabel()) {
      Bus.emit('form:helper:set:options', { field, options })
    }
  }

  const apiCall = async (method, url, data) => {
    return api[method](url, data)
  }

  const hideOptions = (fieldKey, optionIds) => {
    if (form.value) {
      Bus.emit('form:helper:hidden:options', {
        fieldKey,
        actionKey: 'hiddenOptionsKeys',
        actionValue: optionIds,
      })
    }
  }

  const showOptions = (fieldKey, optionIds) => {
    if (form.value) {
      Bus.emit('form:helper:visible:options', {
        fieldKey,
        actionKey: 'visibleOptionsKeys',
        actionValue: optionIds,
      })
    }
  }

  const enable = (field) => {
    if (form.value) {
      Bus.emit('form:helper:set:enable', { field, value: false })
    }
  }

  const disable = (field) => {
    if (form.value) {
      Bus.emit('form:helper:set:enable', { field, value: true })
    }
  }

  const setForm = (formInstance) => {
    form.value = formInstance
  }

  const abort = (message = null) => {
    isFormAborted.value = true
    formAbortMessage.value = message
  }

  const resetAbort = () => {
    formAbortMessage.value = null
    isFormAborted.value = false
  }

  const getAbortMessage = () => {
    return formAbortMessage.value
  }

  const canSubmit = () => {
    return isFormAborted.value !== true
  }

  const prepairFielValueDetails = (item) => {
    if (item) {
      // Get user form fields using useFormComputed helper
      const { userForm } = useFormComputed()
      const form = userForm.value || {}
      // Flatten fields to get all fields including nested ones
      const allFields = flattenFields(form.fields || [])
      const userFields = allFields.filter((f) => !f.isSystemField)
      const fieldMap = {}
      userFields.forEach((f) => {
        fieldMap[f.id] = f.title.toLowerCase()
      })
      const fieldValueDetails = {}
      Object.keys(item.fieldValueDetails || {}).forEach((key) => {
        fieldValueDetails[fieldMap[key]] = item.fieldValueDetails[key]
      })
      return fieldValueDetails
    }
    return {}
  }

  const getLoggedInUser = () => {
    const user = getCurrentUser()
    const fieldValueDetails = prepairFielValueDetails(user)
    return {
      ...user,
      ...fieldValueDetails,
    }
  }

  const addRequester = (item) => {
    const fieldValueDetails = prepairFielValueDetails(item)
    const newUsers = [...users.value, { ...item, ...fieldValueDetails }]
    users.value = UniqBy(newUsers, 'id')
  }

  const hide = (field) => {
    if (form.value) {
      Bus.emit('form:helper:set:hide', {
        field,
        value: true,
      })
    }
  }

  const show = (field) => {
    if (form.value) {
      Bus.emit('form:helper:set:hide', {
        field,
        value: false,
      })
    }
  }

  const excludeFromPayload = (...keys) => {
    keys.forEach((key) => {
      if (!excludedPayloadKeys.value.includes(key)) {
        excludedPayloadKeys.value.push(key)
      }
    })
  }

  const getExcludedPayloadKeys = () => {
    return [...excludedPayloadKeys.value]
  }

  return {
    getValue,
    getUser,
    setValue,
    clearValue,
    setOptions,
    apiCall,
    hideOptions,
    showOptions,
    enable,
    disable,
    setForm,
    abort,
    resetAbort,
    getAbortMessage,
    canSubmit,
    prepairFielValueDetails,
    getLoggedInUser,
    addRequester,
    hide,
    show,
    excludeFromPayload,
    getExcludedPayloadKeys,
  }
}
