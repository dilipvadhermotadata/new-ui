/** Shared render + interaction helpers for the Product/Pickers stories. */
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'

/** Args-driven render with a local v-model so every story is interactive. */
export const renderPicker =
  (Component, width = 280) =>
  (args) => ({
    components: { Component },
    setup() {
      const value = ref(args.modelValue)
      return { args, value }
    },
    template: `<div style="width:${width}px"><Component v-bind="args" v-model="value" /></div>`,
  })

const TRIGGERS =
  '.dropdown-trigger, [role="button"], .ant-select-selector, .ant-picker, input, .ant-input'

/** Clicks the picker's trigger (the first trigger-like element in the canvas). */
export async function openPicker(canvasElement) {
  let el
  await waitFor(() => {
    el = canvasElement.querySelector(TRIGGERS)
    expect(el).toBeTruthy()
  })
  await userEvent.click(el)
}

/** Popups render in document.body: wait for an option with this text there. */
// Options often add detail after the name ("Kenji Tanaka (kenji@…)"), so a
// string matches anywhere in an option's text.
const loose = (text) => (typeof text === 'string' ? new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) : text)

export async function expectOption(text, timeout = 4000) {
  const body = within(document.body)
  // Some matches are hidden copies (search mirror, aria-live); any visible one counts.
  await waitFor(
    () => {
      const all = body.getAllByText(loose(text))
      expect(all.find((n) => n.offsetParent !== null) || all[0]).toBeVisible()
    },
    { timeout }
  )
}

/** `play` for the common case: open the picker, then see `text` in the list. */
export const openAndSee =
  (text) =>
  async ({ canvasElement }) => {
    await openPicker(canvasElement)
    await expectOption(text)
  }

/**
 * `play` for pickers that only search once the user types (e.g. the requester
 * picker needs 2 characters): open, type `term` in the popup's search box,
 * then see `text` in the list.
 */
export const openTypeAndSee =
  (term, text) =>
  async ({ canvasElement }) => {
    await openPicker(canvasElement)
    let input
    await waitFor(() => {
      input = [...document.querySelectorAll('.ant-popover input, .ant-dropdown input, .picker-overlay input')].find((n) => n.offsetParent !== null)
      expect(input).toBeTruthy()
    })
    await userEvent.type(input, term)
    await expectOption(text, 6000)
  }
