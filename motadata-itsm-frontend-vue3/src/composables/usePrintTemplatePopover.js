import { computed, ref } from 'vue'

export function usePrintTemplatePopover({ buildUrl, submit, emit }) {
  const popoverRef = ref(null)
  const data = ref({})
  const processing = ref(false)
  const hasLoadedOptions = ref(false)
  const hasEnabledTemplates = ref(false)

  const handleOpen = () => {
    data.value = { printTemplateId: 0 }
    hasLoadedOptions.value = false
    hasEnabledTemplates.value = false
  }

  // A failed load is not an empty module: the api client has already toasted the
  // error, so leave Print enabled and stay silent rather than claiming no
  // template exists. Reopening the popover remounts the picker and retries.
  const handleTemplatesLoaded = (templates, { failed = false } = {}) => {
    hasLoadedOptions.value = !failed
    hasEnabledTemplates.value = (templates || []).length > 0
  }

  const hide = () => {
    popoverRef.value?.hide?.()
    data.value = {}
    processing.value = false
    emit('trigger')
  }

  const printUrlForRequest = computed(() => buildUrl(data.value.printTemplateId))

  const handleSubmit = () => {
    if (!printUrlForRequest.value) {
      return
    }
    processing.value = true
    return submit(printUrlForRequest.value)
      .then(() => hide())
      .catch(() => {
        processing.value = false
      })
  }

  return {
    popoverRef,
    data,
    processing,
    hasLoadedOptions,
    hasEnabledTemplates,
    printUrlForRequest,
    handleOpen,
    handleTemplatesLoaded,
    handleSubmit,
    hide,
  }
}
