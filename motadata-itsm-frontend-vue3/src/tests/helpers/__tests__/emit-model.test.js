import { describe, it, expect } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { emitModel } from '../emit-model'

// Like the global stubs: no props, no emits declared, never emits on its own.
const Picker = defineComponent({ name: 'Picker', setup: () => () => h('div') })

const Host = defineComponent({
  components: { Picker },
  emits: ['update:modelValue'],
  setup(_, { emit }) {
    const group = ref(null)
    const tech = ref(null)
    const level = ref('low')
    const setTech = (v) => {
      tech.value = v
      emit('update:modelValue', { tech: v })
    }
    return { group, tech, level, setTech }
  },
  template: `
    <div>
      <Picker v-model="group" />
      <Picker :model-value="tech" @update:model-value="setTech" />
      <Picker v-model:value="level" />
      <span class="out">{{ group }}|{{ tech }}|{{ level }}</span>
    </div>`,
})

describe('emitModel', () => {
  it('runs the parent v-model handler of the picker at the given index', async () => {
    const wrapper = mount(Host)

    await emitModel(wrapper, 'Picker', 7)
    await emitModel(wrapper, 'Picker', 9, { index: 1 })

    expect(wrapper.find('.out').text()).toBe('7|9|low')
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ tech: 9 }]])
  })

  it('fires a named model event such as update:value', async () => {
    const wrapper = mount(Host)

    await emitModel(wrapper, Picker, 'high', { index: 2, event: 'update:value' })

    expect(wrapper.find('.out').text()).toBe('||high')
  })

  it('throws a readable error when the picker is not rendered', async () => {
    const wrapper = mount(Host)

    await expect(emitModel(wrapper, 'Picker', 1, { index: 5 })).rejects.toThrow(
      'emitModel: no Picker at index 5 (found 3)'
    )
  })
})
