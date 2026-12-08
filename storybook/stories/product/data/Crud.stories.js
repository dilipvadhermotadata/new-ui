import { ref } from 'vue'
import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoCrud from '@components/crud/_base-crud.vue'
import { PRIORITIES } from '@sb/fixtures'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoCrud` is the renderless state machine behind `FlotoCrudContainer`: it
 * tracks the active and editing item and routes a submitted item to
 * `createFn` (no `id`) or `updateFn` (has `id`), exposing everything through
 * its default scoped slot. Reach for it only when you own the list rendering
 * yourself — for list pages use `FlotoCrudContainer`.
 */
const SEED = [
  { id: 1, name: 'Hardware Failure', priorityId: 3 },
  { id: 2, name: 'Software Installation', priorityId: 2 },
  { id: 3, name: 'Access Request', priorityId: 1 },
]

const meta = {
  title: 'App Components/Data/Crud',
  component: FlotoCrud,
  argTypes: {
    pageSize: { control: 'number', description: 'Kept for API parity with the container (default 25).' },
    defaultItem: { control: 'object', description: 'Merged into every item opened with `create()`.' },
    createFn: { control: false, description: '`(item) => Promise<item>` — called for items without `id`.' },
    updateFn: { control: false, description: '`(item) => Promise<item>` — called for items with `id`.' },
    deleteFn: { control: false, description: '`(item) => Promise`' },
    getFn: { control: false, description: 'Optional loader used by `edit(item)` before opening the form.' },
    onFormHide: { action: 'form-hide', table: { category: 'Events' } },
    default: {
      control: false,
      table: { category: 'Slots' },
      description:
        '`{ activeItem, editingItem, activateItem, resetActiveItem, create, edit, submitForm, remove, hideForm, processing, setProcessing, resetForm }`',
    },
  },
  args: {
    pageSize: 25,
    defaultItem: { priorityId: 2 },
    createFn: fn((item) => new Promise((r) => setTimeout(() => r({ ...item, id: Date.now() }), 400))),
    updateFn: fn((item) => new Promise((r) => setTimeout(() => r({ ...item }), 400))),
    deleteFn: fn(() => Promise.resolve()),
    onFormHide: fn(),
  },
  render: (args) => ({
    setup() {
      const items = ref([...SEED])
      const priorityName = (id) => (PRIORITIES.find((p) => p.id === id) || {}).name
      const save = (submitForm, item) =>
        submitForm(item).then((saved) => {
          const i = items.value.findIndex((x) => x.id === saved.id)
          if (i >= 0) items.value.splice(i, 1, saved)
          else items.value.push(saved)
        })
      const del = (remove, item) => remove(item).then(() => (items.value = items.value.filter((x) => x.id !== item.id)))
      return { args, items, priorityName, save, del }
    },
    template: `
      <FlotoCrud v-bind="args" v-slot="{ create, edit, editingItem, hideForm, submitForm, remove, processing, activeItem, activateItem }">
        <div style="max-width: 560px">
          <div class="flex items-center justify-between mb-2">
            <h5 class="mb-0">Categories</h5>
            <MButton @click="create()">Add Category</MButton>
          </div>
          <div
            v-for="item in items"
            :key="item.id"
            class="flex items-center justify-between p-2 mb-1 rounded border border-solid cursor-pointer"
            :class="activeItem && activeItem.id === item.id ? 'border-primary' : 'border-neutral-lighter'"
            :data-testid="'row-' + item.id"
            @click="activateItem(item)"
          >
            <span>{{ item.name }} <small class="text-neutral-light ml-2">{{ priorityName(item.priorityId) }}</small></span>
            <span class="flex">
              <MButton variant="transparent" class="small-icon-button" :aria-label="'Edit ' + item.name" @click.stop="edit(item)"><MIcon name="pencil" /></MButton>
              <MButton variant="transparent" class="small-icon-button" :aria-label="'Delete ' + item.name" @click.stop="del(remove, item)"><MIcon name="trash-alt" /></MButton>
            </span>
          </div>
          <div v-if="editingItem" class="mt-3 p-3 rounded border border-solid border-neutral-lighter" data-testid="inline-form">
            <h6>{{ editingItem.id ? 'Edit Category' : 'New Category' }}</h6>
            <MInput v-model="editingItem.name" placeholder="Category name" aria-label="Category name" />
            <div class="mt-2">
              <MButton class="mr-2" :loading="processing" @click="save(submitForm, editingItem)">Save</MButton>
              <MButton variant="default" @click="hideForm">Cancel</MButton>
            </div>
          </div>
        </div>
      </FlotoCrud>`,
  }),
}
export default meta

export const Playground = {}

/** `create()` opens an item merged with `defaultItem`; Save routes to `createFn`. */
export const CreateFlow = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Add Category' }))
    const input = await canvas.findByLabelText('Category name')
    await userEvent.type(input, 'Network Outage')
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(args.createFn).toHaveBeenCalledWith(expect.objectContaining({ name: 'Network Outage', priorityId: 2 })))
    await waitFor(() => expect(canvas.getByText('Network Outage')).toBeVisible())
    await waitFor(() => expect(canvas.queryByTestId('inline-form')).toBeNull())
    await expect(args.onFormHide).toHaveBeenCalled()
  },
}

/** `edit(item)` clones the item; Save routes to `updateFn` because it has an `id`. */
export const EditFlow = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Edit Access Request' }))
    const input = await canvas.findByLabelText('Category name')
    await userEvent.clear(input)
    await userEvent.type(input, 'Access & Permissions')
    await userEvent.click(canvas.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(args.updateFn).toHaveBeenCalledWith(expect.objectContaining({ id: 3, name: 'Access & Permissions' })))
    await waitFor(() => expect(canvas.getByText('Access & Permissions')).toBeVisible())
  },
}

export const ActivateAndDelete = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByTestId('row-2'))
    await waitFor(() => expect(canvas.getByTestId('row-2').className).toMatch(/border-primary/))
    await userEvent.click(canvas.getByRole('button', { name: 'Delete Hardware Failure' }))
    await waitFor(() => expect(args.deleteFn).toHaveBeenCalled())
    await waitFor(() => expect(canvas.queryByText('Hardware Failure')).toBeNull())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoCrud')
