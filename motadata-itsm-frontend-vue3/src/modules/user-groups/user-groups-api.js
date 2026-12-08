import api from '@/api'
import {
  transformQualificationForServer,
  // buildNameFilterQuery,
  buildFlatQualificationStructure,
} from '@/data/qualification'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

import {
  transformUserGroupForList,
  transformGroupForCrud,
  transformGroupForServer,
  transformUserGroup,
} from '@/data/user-group'
import { transformUserForList } from '@/data/user'
import { transformSupportData } from '@/data/workflow'
import { transformExportGridDataForServer } from '@/data/report'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

// Add getTechnicianGroupsApi function
export function getTechnicianGroupsApi(quals = [], limit, offset) {
  return getGroupsApi('technician', { quals }, limit, offset)
}

export function getSupportDataApi(type) {
  return api.get(`/${type}/group/supporteddata`).then((data) => transformSupportData(data))
}

export function getGroupsApi(type, { quals }, limit, offset, params = {}) {
  return api
    .post(
      `${portalPublicOrAdminPrefix(false)}/${type}/group/search/byqual`,
      {
        ...(quals
          ? {
              qualDetails: buildFlatQualificationStructure([...(quals || [])].filter(Boolean)),
            }
          : {}),
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
          ...params,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserGroupForList),
        total: data.totalCount,
      }
    })
}

export function createGroupApi(type, data) {
  return api.post(`${type}/group`, transformGroupForServer(data), {
    message: __rootT('created_successfully', {
      resource: `${__rootTc('type_group', { type: __rootTc(type) })}`,
    }),
  })
}

export function getGroupApi(type, id) {
  return api.get(`${type}/group/${id}`).then(transformGroupForCrud)
}

export function updateGroupApi(type, data) {
  return api.patch(`${type}/group/${data.id}`, transformGroupForServer(data), {
    message: __rootT('updated_successfully', {
      resource: `${__rootTc('type_group', { type: __rootTc(type) })}`,
    }),
  })
}

export function deleteGroupApi(type, id) {
  return api.delete(`${type}/group/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: `${__rootTc('type_group', { type: __rootTc(type) })}`,
    }),
  })
}

export function groupsPreviewApi(type, data, limit, offset) {
  return api
    .post(
      `${type}/group/preview`,
      {
        ...data,
        qual: data.qual ? transformQualificationForServer(data.qual) : {},
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformUserForList),
        total: data.totalCount,
      }
    })
}

export function exportDataApi(data) {
  return api.post(
    '/analytics/export/griddata',
    transformExportGridDataForServer(data),
    {
      message: __rootT('export_successfully', {
        resource: __rootTc(data.model),
      }),
    },
    {
      notification: {
        error: {
          message: __rootT('error'),
        },
      },
    }
  )
}

export function getGroupListApi(qualifications, additionalParams = {}) {
  return api
    .post(
      `/group/search/byqual`,
      {
        ...(qualifications ? { qualDetails: qualifications } : {}),
      },
      {
        params: {
          ...additionalParams,
        },
        notify: false,
      }
    )
    .then(({ objectList, totalCount }) => {
      return {
        items: (objectList || []).map(transformUserGroup),
        total: totalCount,
      }
    })
}
