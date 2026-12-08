import { defineComponent, h, ref, onMounted } from 'vue'
import { vi } from 'vitest'

// Runs the real fetchFn the page hands over, then renders one column slot per row.
export function fetchingCrudStub({ limit = 10, offset = 0 } = {}) {
  const refresh = vi.fn()
  const calls = []
  const stub = defineComponent({
    name: 'FlotoCrudContainer',
    inheritAttrs: false,
    props: {
      fetchFn: { type: Function, default: undefined },
      deleteFn: { type: Function, default: undefined },
      columns: { type: Array, default: () => [] },
      perPage: { type: Number, default: undefined },
    },
    setup(props, { slots, expose, attrs }) {
      const items = ref([])
      expose({ refresh })
      onMounted(async () => {
        const res = await props.fetchFn(limit, offset)
        calls.push(res)
        items.value = res.items
      })
      return () =>
        h('div', { class: 'crud', 'data-per-page': String(props.perPage), ...attrs }, [
          ...items.value.map((item, i) =>
            h(
              'div',
              { class: 'row', 'data-row': i },
              props.columns.map((c) =>
                slots[c.key]
                  ? h(
                      'div',
                      { 'data-col': c.key },
                      slots[c.key]({
                        item,
                        remove: () => props.deleteFn?.(item),
                        refreshList: refresh,
                      })
                    )
                  : null
              )
            )
          ),
          slots['add-controls']?.({ refreshList: refresh }),
        ])
    },
  })
  return { stub, refresh, calls }
}
