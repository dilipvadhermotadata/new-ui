import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// add-topic-drawer-methods.test.js drives the setup state directly; this file
// covers the phrase editor and the seeding watcher through the template.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))

import AddTopicDrawer from '../add-topic-drawer.vue'

const stubs = {
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    props: ['open', 'width'],
    emits: ['cancel', 'submit'],
    template:
      '<div class="drawer"><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" :processing="false" /></div>',
  },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue', 'label', 'rules', 'vid', 'placeholder', 'type'],
    emits: ['update:modelValue'],
    template: '<div class="form-item"><slot /></div>',
  },
  MButton: {
    name: 'MButton',
    props: ['disabled', 'loading', 'variant'],
    template: '<button :disabled="disabled"><slot /></button>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
}

// the open watcher is not immediate, so the drawer must be opened after
// mount for the seeding pass to run
const mountDrawer = (props = {}) =>
  mount(AddTopicDrawer, { props: { open: true, ...props }, global: { stubs } })

const openDrawer = async (props = {}) => {
  const w = mount(AddTopicDrawer, { props: { open: false, ...props }, global: { stubs } })
  await w.setProps({ open: true })
  return w
}

const st = (w) => w.vm.$.setupState
const phraseFields = (w) =>
  w
    .findAllComponents({ name: 'FlotoFormItem' })
    .filter((c) => (c.props('vid') || '').startsWith('phrase_'))

beforeEach(() => vi.clearAllMocks())

describe('AddTopicDrawer — heading and seeding', () => {
  it('titles itself for a new topic', () => {
    expect(mountDrawer({ topic: null }).text()).toContain('add_topic')
  })

  it('titles itself for an existing topic', () => {
    expect(mountDrawer({ topic: { name: 'Refunds' } }).text()).toContain('edit_topic')
  })

  it('opens blank for a new topic', () => {
    expect(st(mountDrawer({ topic: null })).formData).toEqual({
      name: '',
      description: '',
      examplePhrases: [],
    })
  })

  it('seeds from the topic being edited', async () => {
    const w = await openDrawer({
      topic: { name: 'Refunds', description: 'About refunds', examplePhrases: ['a', 'b'] },
    })
    expect(st(w).formData).toEqual({
      name: 'Refunds',
      description: 'About refunds',
      examplePhrases: ['a', 'b'],
    })
  })

  it('copies the phrases so edits do not leak back into the topic', async () => {
    const topic = { name: 'Refunds', examplePhrases: ['a'] }
    const w = await openDrawer({ topic })
    st(w).formData.examplePhrases.push('b')
    expect(topic.examplePhrases).toEqual(['a'])
  })

  it('defaults the fields a topic omits', () => {
    expect(st(mountDrawer({ topic: { id: 1 } })).formData).toEqual({
      name: '',
      description: '',
      examplePhrases: [],
    })
  })

  it('ignores a non-array phrase list', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: 'not an array' } })
    expect(st(w).formData.examplePhrases).toEqual([])
  })

  it('re-seeds each time the drawer reopens', async () => {
    const w = mountDrawer({ open: false, topic: { name: 'Refunds' } })
    st(w).formData.name = 'edited'
    await w.setProps({ open: true })
    expect(st(w).formData.name).toBe('Refunds')
  })

  it('mirrors the open state back to the parent', async () => {
    const w = mountDrawer({ open: false })
    await w.setProps({ open: true })
    expect(w.emitted('update:open').at(-1)).toEqual([true])
  })
})

describe('AddTopicDrawer — phrase editor', () => {
  const addBtn = (w) => w.findAll('button').find((b) => b.text().includes('add_phrase'))

  it('starts with no phrase rows', () => {
    const w = mountDrawer({ topic: null })
    expect(phraseFields(w)).toHaveLength(0)
  })

  it('renders one row per phrase', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: ['a', 'b'] } })
    expect(phraseFields(w)).toHaveLength(2)
  })

  it('adds a blank row from the add button', async () => {
    const w = mountDrawer({ topic: null })
    await addBtn(w).trigger('click')
    expect(st(w).formData.examplePhrases).toEqual([''])
    expect(phraseFields(w)).toHaveLength(1)
  })

  it('caps the phrase list at three', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: ['a', 'b', 'c'] } })
    expect(addBtn(w).attributes('disabled')).toBeDefined()
  })

  it('leaves the add button live below the cap', () => {
    const w = mountDrawer({ topic: { name: 'X', examplePhrases: ['a', 'b'] } })
    expect(addBtn(w).attributes('disabled')).toBeUndefined()
  })

  it('records what is typed into a phrase row', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: ['a'] } })
    await phraseFields(w)[0].vm.$emit('update:modelValue', 'refund my order')
    expect(st(w).formData.examplePhrases[0]).toBe('refund my order')
  })

  it('removes the row the user deletes', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: ['a', 'b', 'c'] } })
    await w.findAll('button[aria-label="Remove phrase"]')[1].trigger('click')
    expect(st(w).formData.examplePhrases).toEqual(['a', 'c'])
    await nextTick()
    expect(phraseFields(w)).toHaveLength(2)
  })
})

describe('AddTopicDrawer — name and definition', () => {
  const topLevel = (w) =>
    w
      .findAllComponents({ name: 'FlotoFormItem' })
      .filter((c) => !(c.props('vid') || '').startsWith('phrase_'))

  it('records the topic name', async () => {
    const w = mountDrawer({ topic: null })
    await topLevel(w)[0].vm.$emit('update:modelValue', 'Refunds')
    expect(st(w).formData.name).toBe('Refunds')
  })

  it('records the definition', async () => {
    const w = mountDrawer({ topic: null })
    await topLevel(w)[1].vm.$emit('update:modelValue', 'About refunds')
    expect(st(w).formData.description).toBe('About refunds')
  })

  it('renders the definition as a textarea', () => {
    expect(topLevel(mountDrawer({ topic: null }))[1].props('type')).toBe('textarea')
  })
})

describe('AddTopicDrawer — saving and cancelling', () => {
  it('saves the topic and closes', async () => {
    const w = await openDrawer({
      topic: { name: 'Refunds', description: 'd', examplePhrases: ['a'] },
    })
    await w.find('#add-btn').trigger('click')
    expect(w.emitted('save')[0][0]).toEqual({
      name: 'Refunds',
      description: 'd',
      examplePhrases: ['a'],
    })
    expect(w.emitted('cancel')).toHaveLength(1)
  })

  it('trims each phrase and drops the blank ones', async () => {
    const w = await openDrawer({
      topic: { name: 'X', examplePhrases: ['  a  ', '', '   ', 'b'] },
    })
    await w.find('#add-btn').trigger('click')
    expect(w.emitted('save')[0][0].examplePhrases).toEqual(['a', 'b'])
  })

  it('coerces a non-string phrase before trimming', async () => {
    const w = await openDrawer({ topic: { name: 'X', examplePhrases: [42] } })
    await w.find('#add-btn').trigger('click')
    expect(w.emitted('save')[0][0].examplePhrases).toEqual(['42'])
  })

  it('cancels without saving', async () => {
    const w = mountDrawer({ topic: null })
    await w.find('#cancel-btn').trigger('click')
    expect(w.emitted('save')).toBeUndefined()
    expect(w.emitted('cancel')).toHaveLength(1)
    expect(w.emitted('update:open').at(-1)).toEqual([false])
  })
})
