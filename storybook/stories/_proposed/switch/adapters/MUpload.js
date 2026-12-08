// <MUpload> → <DsFileUpload>. Drag-and-drop uploads (type="drag") become the
// dropzone; an upload with its own trigger (a button in the slot) becomes the
// "Attach" button. The product file list ({ name, status, percent }) is shown.
import { h } from 'vue'
import DsFileUpload from '../../DsFileUpload.vue'
import { textOf, emitAll } from '../forms-util'

const STATUS = { uploading: 'uploading', done: 'done', success: 'done', error: 'error', removed: 'done' }

export default (p, slots, { bool }) => {
  const list = p.fileList || p.defaultFileList || []
  const label = slots.default ? textOf(slots.default) : ''
  return h(DsFileUpload, {
    variant: p.type === 'drag' || /drag/i.test(String(p.class || '')) || (!label && !slots.default) ? 'dropzone' : 'button',
    label: label || undefined,
    multiple: p.multiple === undefined ? false : bool(p.multiple),
    accept: p.accept,
    disabled: bool(p.disabled),
    files: list.map((f) => ({ uid: f.uid, name: f.name, size: f.size ? `${Math.max(1, Math.round(f.size / 1024))} KB` : '', status: STATUS[f.status] || 'done', progress: Math.round(f.percent || 0), error: f.response?.message })),
    class: p.class,
    style: p.style,
    onSelect: (files) => files.forEach((file) => emitAll(p, ['onChange'], { file, fileList: [...list, file] })),
    onRemove: (f) => emitAll(p, ['onRemove'], f),
  })
}
