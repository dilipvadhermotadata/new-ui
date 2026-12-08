import api from '@api'
import { transformNotes, transformNotesForServer } from '@data/notes'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
const __t = getRootTranslator()
const __tc = getRootPluaralTranslator()

export function getNoteApi(moduleName, id, pageSize, offset) {
  return api
    .get(`${moduleName}/${id}/note/`, {
      params: {
        offset: offset || 0,
        size: pageSize || 1000,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformNotes),
        total: data.totalCount,
      }
    })
}

export function createNoteApi(moduleName, id, note) {
  return api
    .post(`${moduleName}/${id}/note`, transformNotesForServer(note), {
      message: __t('created_successfully', { resource: __tc('note') }),
    })
    .then((data) => transformNotes(data))
}

export function updateNoteApi(moduleName, refId, { id, ...note }) {
  return api
    .patch(`${moduleName}/${refId}/note/${id}`, transformNotesForServer(note), {
      message: __t('updated_successfully', { resource: __tc('note') }),
    })
    .then((data) => transformNotes(data))
}

export function deleteNoteApi(moduleName, refId, { id }) {
  return api.delete(`${moduleName}/${refId}/note/${id}`, {
    message: __t('removed_successfully', { resource: __tc('note') }),
  })
}
