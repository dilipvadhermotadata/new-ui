/**
 * Binding-stub helpers — catch template-typo bugs in component bindings.
 *
 * Problem: tests that assert `wrapper.text().toContain('foo')` do NOT catch
 * a template typo like `:model-value="modelValue.remoteofficeId"` (lowercase)
 * because they only inspect rendered text, not the bound props of children.
 *
 * Solution: replace the child component with a tiny render-function stub
 * that reflects each declared prop into a `data-<kebab-prop>` attribute on
 * its root element. The test then asserts the data attribute equals the
 * expected value. If the parent's binding key is renamed, the data attr
 * becomes `'undefined'` (or `'null'`) and the assertion fails.
 *
 * Usage with vi.mock (for non-globally-registered components):
 *
 *   import { bindingStub } from '@tests/helpers/binding-stub'
 *
 *   vi.mock('@components/data-picker/remote-office-picker.vue', () =>
 *     bindingStub('RemoteOfficePicker', ['modelValue', 'disabled'])
 *   )
 *
 * Usage with mount() global.stubs (for globally-registered Floto and M stubs):
 *
 *   import { bindingStubComponent } from '@tests/helpers/binding-stub'
 *
 *   mount(MyComponent, {
 *     props,
 *     global: {
 *       stubs: {
 *         FlotoUserDrawer: bindingStubComponent('FlotoUserDrawer', ['userId']),
 *       },
 *     },
 *   })
 *
 * Then assert:
 *
 *   const el = wrapper.find('.stub-RemoteOfficePicker')
 *   expect(el.attributes('data-model-value')).toBe(String(expectedValue))
 *
 * Helper:
 *
 *   import { expectBound } from '@tests/helpers/binding-stub'
 *   expectBound(wrapper, 'RemoteOfficePicker', 'modelValue', 1)
 */

import { h } from 'vue'

/**
 * Convert a camelCase prop name to kebab-case for data attributes.
 */
function kebab(name) {
  return name.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`)
}

/**
 * Build a render-function component that reflects every prop in propNames
 * into a `data-<kebab-prop>` attribute on its root element.
 */
export function bindingStubComponent(name, propNames) {
  return {
    name,
    props: propNames.reduce((acc, p) => {
      acc[p] = { default: null }
      return acc
    }, {}),
    render() {
      const attrs = { class: `stub-${name}` }
      for (const p of propNames) {
        attrs[`data-${kebab(p)}`] = String(this[p])
      }
      return h('div', attrs)
    },
  }
}

/**
 * Convenience for vi.mock() factories — returns the `{ default: ... }`
 * shape that ESM imports expect.
 */
export function bindingStub(name, propNames) {
  return { default: bindingStubComponent(name, propNames) }
}

/**
 * Assert that a child component (mounted as a binding stub) received the
 * expected value for one of its props. Fails clearly if the binding key
 * was renamed in the parent template.
 */
export function expectBound(wrapper, stubName, propName, expected) {
  const el = wrapper.find(`.stub-${stubName}`)
  if (!el.exists()) {
    throw new Error(
      `expectBound: could not find .stub-${stubName} in wrapper. ` +
        `Did you forget to mock ${stubName} with bindingStub()?`
    )
  }
  const got = el.attributes(`data-${kebab(propName)}`)
  if (String(got) !== String(expected)) {
    throw new Error(
      `expectBound: ${stubName}.${propName} expected "${expected}" but got "${got}". ` +
        `This usually means the parent template's binding key was renamed.`
    )
  }
}
