import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoModuleTabs from '@components/_base-module-tabs.vue'
import { withLicense, ACTIVE_LICENSE } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Tab strip that switches an admin/list page between ITSM modules (Request,
 * Problem, Change, Asset …). Tabs are filtered by the **license** (modules the
 * tenant bought), then by `availableModules`, minus `excludedModules`, plus
 * `additionalModules`. If the current value is not available it auto-selects
 * the first tab and emits `change`.
 *
 * Stories run with a licensed tenant (Request, Service Catalog, Problem, Change,
 * Release, Asset, CMDB, Contract, Purchase, Project). For generic tabs use `MTab`.
 */
const meta = {
  title: 'App Components/Navigation/Module Tabs',
  component: FlotoModuleTabs,
  decorators: [withLicense(ACTIVE_LICENSE)],
  argTypes: {
    modelValue: {
      control: 'select',
      options: ['request', 'service_catalog', 'problem', 'change', 'release', 'asset', 'cmdb', 'knowledge', 'contract', 'purchase', 'project'],
      description: 'Active module (`v-model`). Required.',
    },
    availableModules: { control: 'object', description: 'Whitelist of module names. When it includes `service_catalog`, Request splits into Incident + Service Request.' },
    excludedModules: { control: 'object', description: 'Modules to hide. Default `[user, user_leave, task]`.' },
    additionalModules: { control: 'object', description: 'Extra tabs: `[{ moduleName, text }]`.' },
    moduleConfigMap: { control: 'object', description: 'Per-module overrides, e.g. `{ asset: { displayName } }`.' },
    showAssetUpdateModule: { control: 'boolean' },
    noClick: { control: 'boolean', description: 'Disable pointer events (read-only strip).' },
    usePadding: { control: 'boolean', description: 'Adds `px-4` around the tabs.' },
    wrapperClass: { control: 'text' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
    onChange: { action: 'change', table: { category: 'Events' } },
  },
  args: {
    modelValue: 'request',
    availableModules: ['request', 'problem', 'change', 'release', 'asset', 'knowledge'],
    excludedModules: ['user', 'user_leave', 'task'],
    additionalModules: undefined,
    moduleConfigMap: {},
    showAssetUpdateModule: false,
    noClick: false,
    usePadding: false,
    wrapperClass: '',
    'onUpdate:modelValue': fn(),
    onChange: fn(),
  },
  render: (args) => ({
    components: { FlotoModuleTabs },
    setup() {
      const value = ref(args.modelValue)
      const onUpdate = (v) => {
        value.value = v
        args['onUpdate:modelValue']?.(v)
      }
      return { args, value, onUpdate }
    },
    template: `
      <div style="max-width:960px">
        <FlotoModuleTabs v-bind="args" :model-value="value" @update:model-value="onUpdate" />
        <p class="mt-3 text-neutral-light" data-testid="active">Showing approvals for: <b>{{ value }}</b></p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Click a tab: `update:modelValue` + `change` fire with the module name. */
export const SwitchModule = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(await canvas.findByRole('tab', { name: /change/i }))
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith('change'))
    await expect(args['onUpdate:modelValue']).toHaveBeenCalledWith('change')
    await expect(canvas.getByTestId('active')).toHaveTextContent('change')
  },
}

/** With `service_catalog` available, Request becomes **Incident** + **Service Request**. */
export const WithServiceCatalog = {
  args: { availableModules: ['request', 'service_catalog', 'problem', 'change'] },
}

/** Every licensed module (default exclusions only). */
export const AllLicensedModules = { args: { availableModules: undefined } }

export const AdditionalModules = {
  args: {
    availableModules: ['request', 'problem', 'change'],
    additionalModules: [
      { moduleName: 'sla', text: 'SLA' },
      { moduleName: 'ola', text: 'OLA' },
    ],
  },
}

/** `moduleConfigMap` renames a module tab. */
export const RenamedAsset = {
  args: {
    availableModules: ['request', 'asset', 'cmdb'],
    moduleConfigMap: { asset: { displayName: 'Hardware & Software' } },
  },
}

/** Value not available → the first tab is selected automatically. */
export const InvalidValueFallsBack = {
  args: { modelValue: 'purchase', availableModules: ['problem', 'change'] },
  play: async ({ args }) => {
    await waitFor(() => expect(args.onChange).toHaveBeenCalledWith('problem'))
  },
}

export const ReadOnly = { args: { noClick: true } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoModuleTabs')
