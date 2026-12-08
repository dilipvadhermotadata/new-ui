// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, ref } from 'vue'

const LABELS = {
  host_name: 'Host Name',
  ip_address: 'IP Address',
  endpoint_id: 'Endpoint ID',
  kb_number: 'KB Number',
  patch_id: 'Patch ID',
  uuid: 'UUID',
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => LABELS[key] || key,
  }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: ref(false) }),
}))

const readSpreadsheetRows = vi.fn()
vi.mock('@utils/spreadsheet-reader', () => ({
  readSpreadsheetRows: (...args) => readSpreadsheetRows(...args),
}))

import ImportFilterDrawer from '../import-filter-drawer.vue'

const hide = vi.fn()

const stubs = {
  FlotoDrawer: {
    name: 'FlotoDrawer',
    template:
      '<div><slot name="title" /><slot /><div class="actions"><slot name="actions" :hide="hide" /></div></div>',
    setup: () => ({ hide }),
  },
  FlotoAttachment: {
    name: 'FlotoAttachment',
    props: {
      modelValue: Array,
      allowedExtensions: Array,
      localOnly: Boolean,
      maxFiles: Number,
      uploadApi: String,
      showUploadList: Boolean,
    },
    emits: ['update:modelValue'],
    template: '<div class="attachment" />',
  },
  FileList: {
    name: 'FileList',
    props: { fileList: Array, local: Boolean },
    emits: ['remove'],
    template: '<div class="file-list" />',
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="picker" />',
  },
  MButton: {
    name: 'MButton',
    props: ['disabled', 'loading'],
    template: '<button :disabled="disabled"><slot /></button>',
  },
  MAlert: { name: 'MAlert', template: '<div class="alert"><slot /></div>' },
  MRadioGroup: {
    name: 'MRadioGroup',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="radio" />',
  },
}

const importFn = vi.fn(() => Promise.resolve())

const mountDrawer = (props = {}) =>
  mount(ImportFilterDrawer, {
    props: { open: true, type: 'endpoint', importFn, ...props },
    global: { stubs },
  })

const csvFile = (name = 'hosts.csv', size = 10) => {
  const file = new File(['x'], name)
  Object.defineProperty(file, 'size', { value: size })
  return file
}

const attachment = (wrapper) => wrapper.findComponent({ name: 'FlotoAttachment' })
const picker = (wrapper, id) =>
  wrapper.find(`#${id}`).findComponent({ name: 'FlotoDropdownPicker' })

const selectFile = async (wrapper, file = csvFile()) => {
  attachment(wrapper).vm.$emit('update:modelValue', [file])
  await nextTick()
}

const withFile = async (wrapper, rows, file) => {
  readSpreadsheetRows.mockResolvedValueOnce(rows)
  await selectFile(wrapper, file)
}

const clickNext = async (wrapper) => {
  await wrapper.find('#import-filter-next').trigger('click')
  await flushPromises()
}

const clickImport = async (wrapper) => {
  await wrapper.find('#import-filter-submit').trigger('click')
  // Import yields a tick so its loader paints before the values are read
  await new Promise((resolve) => setTimeout(resolve))
  await flushPromises()
}

const toMapping = async (wrapper, rows, file) => {
  await withFile(wrapper, rows, file)
  await clickNext(wrapper)
}

const qualsOf = (wrapper) => importFn.mock.calls[0][0].qualifications

const choose = async (wrapper, { column, operator = 'in_case_insensitive', field }) => {
  picker(wrapper, 'import-filter-column').vm.$emit('update:modelValue', column)
  picker(wrapper, 'import-filter-operator').vm.$emit('update:modelValue', operator)
  picker(wrapper, 'import-filter-field').vm.$emit('update:modelValue', field)
  await nextTick()
}

const HOSTS = [
  ['Serial', 'host name', 'IP Address'],
  ['1', 'h1', '10.0.0.1'],
  ['2', ' H1 ', '10.0.0.2'],
  ['3', '', '10.0.0.3'],
  ['4', 'h2', ''],
]

describe('ImportFilterDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    readSpreadsheetRows.mockReset()
  })

  describe('file', () => {
    it('keeps the file local instead of uploading it', () => {
      const wrapper = mountDrawer()
      expect(attachment(wrapper).props('localOnly')).toBe(true)
      expect(attachment(wrapper).props('uploadApi')).toBeUndefined()
      expect(attachment(wrapper).props('maxFiles')).toBe(1)
    })

    it('shows the picked file in the shared file chip, trash only, instead of the local list', async () => {
      const wrapper = mountDrawer()
      expect(attachment(wrapper).props('showUploadList')).toBe(false)
      await selectFile(wrapper, csvFile('hosts.csv'))

      const list = wrapper.findComponent({ name: 'FileList' })
      expect(list.props('local')).toBe(true)
      expect(list.props('fileList')).toEqual([{ refFileName: 'hosts.csv', realName: 'hosts.csv' }])
    })

    it('removes the file from its trash action', async () => {
      const wrapper = mountDrawer()
      await selectFile(wrapper)

      wrapper.findComponent({ name: 'FileList' }).vm.$emit('remove')
      await nextTick()

      expect(attachment(wrapper).props('modelValue')).toEqual([])
      expect(wrapper.find('#import-filter-next').attributes('disabled')).toBeDefined()
    })

    it('allows csv by default and xlsx after switching to Excel, clearing the file', async () => {
      const wrapper = mountDrawer()
      expect(attachment(wrapper).props('allowedExtensions')).toEqual(['csv'])
      await selectFile(wrapper)

      wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'excel')
      await nextTick()

      expect(attachment(wrapper).props('allowedExtensions')).toEqual(['xlsx'])
      expect(attachment(wrapper).props('modelValue')).toEqual([])
    })

    it('starts on the upload step with Next and no mapping', () => {
      const wrapper = mountDrawer()
      expect(wrapper.find('#import-filter-upload-step').exists()).toBe(true)
      expect(wrapper.find('#import-filter-mapping-step').exists()).toBe(false)
      expect(wrapper.find('#import-filter-submit').exists()).toBe(false)
    })

    it('disables Next until a file is selected', async () => {
      const wrapper = mountDrawer()
      expect(wrapper.find('#import-filter-next').attributes('disabled')).toBeDefined()
      await selectFile(wrapper)
      expect(wrapper.find('#import-filter-next').attributes('disabled')).toBeUndefined()
    })

    it('accepts a file of exactly 5 MB', async () => {
      const wrapper = mountDrawer()
      await selectFile(wrapper, csvFile('ok.csv', 5 * 1024 * 1024))

      expect(wrapper.find('#import-filter-error').exists()).toBe(false)
      expect(attachment(wrapper).props('modelValue')).toHaveLength(1)
    })

    it('shows an error when more than one file is dropped', async () => {
      const wrapper = mountDrawer()
      const dropzone = attachment(wrapper).element.parentElement
      dropzone.dispatchEvent(
        Object.assign(new Event('drop', { bubbles: true, cancelable: true }), {
          dataTransfer: { files: [csvFile('a.csv'), csvFile('b.csv')] },
        })
      )
      await nextTick()

      expect(wrapper.find('#import-filter-error').text()).toBe('import_filter_one_file_only')
    })

    it('shows an error when a dropped file has an unsupported type', async () => {
      const wrapper = mountDrawer()
      const event = Object.assign(new Event('drop', { bubbles: true, cancelable: true }), {
        dataTransfer: { files: [csvFile('a.txt')] },
      })
      attachment(wrapper).element.parentElement.dispatchEvent(event)
      await nextTick()

      expect(wrapper.find('#import-filter-error').text()).toBe('unsupported_file_type')
      expect(event.defaultPrevented).toBe(true)
    })

    it('lets a single supported dropped file through to the upload control', async () => {
      const wrapper = mountDrawer()
      const event = Object.assign(new Event('drop', { bubbles: true, cancelable: true }), {
        dataTransfer: { files: [csvFile('a.csv')] },
      })
      attachment(wrapper).element.parentElement.dispatchEvent(event)
      await nextTick()

      expect(wrapper.find('#import-filter-error').exists()).toBe(false)
      expect(event.defaultPrevented).toBe(false)
    })

    it.each([
      ['an empty file', []],
      ['a file with only a header row', [['Host Name']]],
    ])('shows an error and stays on the upload step for %s', async (_, rows) => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, rows)

      expect(wrapper.find('#import-filter-error').text()).toBe('import_filter_empty_file')
      expect(wrapper.find('#import-filter-mapping-step').exists()).toBe(false)
    })

    it('shows an error and stays on the upload step when the file cannot be read', async () => {
      const wrapper = mountDrawer()
      readSpreadsheetRows.mockRejectedValueOnce(new Error('corrupt'))
      await selectFile(wrapper)
      await clickNext(wrapper)

      expect(wrapper.find('#import-filter-error').text()).toBe('import_filter_unreadable_file')
      expect(wrapper.find('#import-filter-mapping-step').exists()).toBe(false)
    })
  })

  describe('mapping', () => {
    it('shows System Field, Operator and File Column in that order', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)

      const ids = wrapper
        .findAll('#import-filter-mapping-step [id^="import-filter-"]')
        .map((el) => el.attributes('id'))
      expect(ids).toEqual(['import-filter-field', 'import-filter-operator', 'import-filter-column'])
    })

    it('selects the first option of each picker by default', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)

      expect(wrapper.find('#import-filter-upload-step').exists()).toBe(false)
      expect(wrapper.findAll('#import-filter-column')).toHaveLength(1)
      expect(picker(wrapper, 'import-filter-field').props('modelValue')).toBe('name')
      expect(picker(wrapper, 'import-filter-operator').props('modelValue')).toBe(
        'in_case_insensitive'
      )
      expect(picker(wrapper, 'import-filter-column').props('modelValue')).toBe('0')
    })

    it('offers every file header as a File Column option', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)

      expect(picker(wrapper, 'import-filter-column').props('options')).toEqual([
        { key: '0', text: 'Serial', columnIndex: 0 },
        { key: '1', text: 'host name', columnIndex: 1 },
        { key: '2', text: 'IP Address', columnIndex: 2 },
      ])
    })

    it('offers only the In and Not In operators', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)

      expect(
        picker(wrapper, 'import-filter-operator')
          .props('options')
          .map((o) => o.key)
      ).toEqual(['in_case_insensitive', 'not_in_case_insensitive'])
    })

    it.each([
      ['endpoint', ['Endpoint ID', 'Host Name', 'IP Address']],
      ['patch', ['Patch ID', 'KB Number', 'UUID']],
    ])('offers the %s system fields', async (type, labels) => {
      const wrapper = mountDrawer({ type })
      await toMapping(wrapper, HOSTS)

      expect(
        picker(wrapper, 'import-filter-field')
          .props('options')
          .map((o) => o.text)
      ).toEqual(labels)
    })

    it('disables Import while any of column, operator or field is cleared', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)
      const submit = () => wrapper.find('#import-filter-submit').attributes('disabled')

      expect(submit()).toBeUndefined()
      picker(wrapper, 'import-filter-field').vm.$emit('update:modelValue', undefined)
      await nextTick()
      expect(submit()).toBeDefined()
      picker(wrapper, 'import-filter-field').vm.$emit('update:modelValue', 'hostName')
      await nextTick()
      expect(submit()).toBeUndefined()
    })

    it('goes back to the upload step keeping the file', async () => {
      const wrapper = mountDrawer()
      const file = csvFile()
      await toMapping(wrapper, HOSTS, file)

      await wrapper.find('#import-filter-previous').trigger('click')

      expect(wrapper.find('#import-filter-upload-step').exists()).toBe(true)
      expect(attachment(wrapper).props('modelValue')).toEqual([file])
    })

    it('emits one condition from the chosen column and closes', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)
      await choose(wrapper, { column: '1', field: 'hostName' })

      await clickImport(wrapper)

      const [payload] = importFn.mock.calls[0]
      expect(payload.fileName).toBe('hosts.csv')
      expect(payload.qualifications).toHaveLength(1)
      expect(payload.qualifications[0]).toMatchObject({
        leftOperand: { key: 'agent.hostName' },
        operator: 'in_case_insensitive',
        rightOperand: { value: { value: ['h1', 'h2'] } },
      })
      expect(hide).toHaveBeenCalled()
    })

    it('reads any column against any system field, with Not In', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)
      await choose(wrapper, {
        column: '2',
        operator: 'not_in_case_insensitive',
        field: 'name',
      })

      await clickImport(wrapper)

      expect(qualsOf(wrapper)[0]).toMatchObject({
        leftOperand: { key: 'agent.name' },
        operator: 'not_in_case_insensitive',
        rightOperand: { value: { value: ['10.0.0.1', '10.0.0.2', '10.0.0.3'] } },
      })
    })

    it('reads the headers below a list export title block', async () => {
      const wrapper = mountDrawer({ type: 'patch' })
      await toMapping(wrapper, [
        ['', 'Acme Corp'],
        ['List of Patches'],
        ['by Admin at : Tue, Nov 03, 2026 07:03 PM'],
        ['showing first 10000 records.'],
        ['Patch ID', 'Name', 'KB Number'],
        ['PCH-1', 'libxml2 update', 'KB1'],
        ['PCH-2', 'Office update', 'KB2'],
      ])
      await choose(wrapper, { column: '0', field: 'name' })

      await clickImport(wrapper)

      expect(qualsOf(wrapper)[0]).toMatchObject({
        leftOperand: { key: 'patch.name' },
        rightOperand: { value: { value: ['PCH-1', 'PCH-2'] } },
      })
    })

    it('shows an error and does not import when the column has no values', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, [
        ['Host Name', 'IP'],
        ['', '1'],
        ['  ', '2'],
      ])
      await choose(wrapper, { column: '0', field: 'hostName' })

      await clickImport(wrapper)

      expect(wrapper.find('#import-filter-error').text()).toBe('import_filter_no_values')
      expect(importFn).not.toHaveBeenCalled()
      expect(hide).not.toHaveBeenCalled()
    })

    it('keeps Import loading and the drawer open until the list has loaded', async () => {
      let finishLoading
      importFn.mockImplementationOnce(() => new Promise((resolve) => (finishLoading = resolve)))
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)
      await choose(wrapper, { column: '1', field: 'hostName' })

      await clickImport(wrapper)

      const submit = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((button) => button.attributes('id') === 'import-filter-submit')
      expect(submit.props('loading')).toBe(true)
      expect(wrapper.find('#import-filter-cancel').attributes('disabled')).toBeDefined()
      expect(hide).not.toHaveBeenCalled()

      finishLoading()
      await flushPromises()

      expect(submit.props('loading')).toBe(false)
      expect(hide).toHaveBeenCalled()
    })

    it('saves the choices with the column by header name', async () => {
      const wrapper = mountDrawer()
      await toMapping(wrapper, HOSTS)
      await choose(wrapper, { column: '2', field: 'ipAddress' })

      await clickImport(wrapper)

      expect(importFn.mock.calls[0][0].state).toMatchObject({
        fileType: 'csv',
        columnName: 'IP Address',
        operator: 'in_case_insensitive',
        fieldKey: 'ipAddress',
      })
    })
  })

  describe('changing an applied import', () => {
    const appliedState = (file) => ({
      file,
      fileType: 'csv',
      columnName: 'IP Address',
      operator: 'not_in_case_insensitive',
      fieldKey: 'ipAddress',
    })

    it('reopens on the upload step with the applied file', () => {
      const file = csvFile()
      const wrapper = mountDrawer({ initialState: appliedState(file) })

      expect(wrapper.find('#import-filter-upload-step').exists()).toBe(true)
      expect(attachment(wrapper).props('modelValue')).toEqual([file])
    })

    it('restores the applied choices', async () => {
      const wrapper = mountDrawer({ initialState: appliedState(csvFile()) })
      readSpreadsheetRows.mockResolvedValueOnce(HOSTS)
      await clickNext(wrapper)

      expect(picker(wrapper, 'import-filter-column').props('modelValue')).toBe('2')
      expect(picker(wrapper, 'import-filter-operator').props('modelValue')).toBe(
        'not_in_case_insensitive'
      )
      expect(picker(wrapper, 'import-filter-field').props('modelValue')).toBe('ipAddress')
    })

    it('falls back to the first File Column when the new file lacks the applied column', async () => {
      const wrapper = mountDrawer({ initialState: appliedState(csvFile()) })
      readSpreadsheetRows.mockResolvedValueOnce([['Serial'], ['1']])
      await clickNext(wrapper)

      expect(picker(wrapper, 'import-filter-column').props('modelValue')).toBe('0')
    })

    it('starts clean when reopened after the import was cancelled', async () => {
      const wrapper = mountDrawer({ initialState: appliedState(csvFile()) })
      await wrapper.setProps({ open: false, initialState: undefined })
      await wrapper.setProps({ open: true })

      expect(attachment(wrapper).props('modelValue')).toEqual([])
    })
  })
})
