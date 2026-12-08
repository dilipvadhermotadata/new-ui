import { ref, computed, watch } from 'vue'

export function useVisibility(props, emit) {
  // Use direct prop access instead of toRefs to avoid reactivity issues
  const disabled = props.disabled ?? false
  const defaultOpen = props.defaultOpen ?? undefined
  const open = props.open ?? undefined

  const disabledRef = ref(disabled)
  const defaultOpenRef = ref(defaultOpen)
  const openRef = ref(open)

  const currentOpen = ref(defaultOpenRef.value || false)

  const isOpen = computed({
    get: () => (openRef.value !== undefined ? openRef.value : currentOpen.value),
    set: (v) => {
      if (openRef.value !== undefined) return
      currentOpen.value = v
    },
  })

  // Watch for defaultOpen changes and emit show event
  watch(
    defaultOpenRef,
    (value) => {
      if (value) {
        currentOpen.value = true
        emit('show')
      }
    },
    { immediate: true },
  )

  const visibleChange = (value) => {
    if (disabledRef.value || openRef.value !== undefined || isOpen.value === value) return

    isOpen.value = value

    emit(value ? 'show' : 'hide')
  }

  function toggle() {
    visibleChange(!isOpen.value)
  }

  function show() {
    visibleChange(true)
  }

  function hide() {
    visibleChange(false)
  }

  return { visibleChange, isOpen, toggle, show, hide }
}
