import api from '@api'

import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

export function transformAllocation(allocation) {
  return {
    id: allocation.id,
    statusId: allocation.statusId,
    quantity: allocation.quantity,
    targetType: allocation.targetType,
    allocatedUserId: allocation.allocatedUserId,
    locationId: allocation.locationId,
    departmentId: allocation.departmentId,
    assetId: allocation.assetId,
    description: allocation.description,
    issuedDate: allocation.issuedDate,
    createdBy: allocation.createdById,
    updatedAt: allocation.updatedTime,
    canDelete: allocation.deleteableOob,
    canEdit: allocation.updatebleOob,
  }
}

export function transformAllocationForServer(allocation) {
  return {
    statusId: allocation.statusId,
    quantity: allocation.quantity,
    // cleared pickers yield undefined, which JSON drops — PATCH would then keep the old value
    targetType: allocation.targetType || null,
    allocatedUserId: allocation.allocatedUserId,
    locationId: allocation.locationId,
    departmentId: allocation.departmentId,
    assetId: allocation.assetId || 0,
    assetTypeId: allocation.assetTypeId,
    description: allocation.description,
    issuedDate: allocation.issuedDate,
  }
}

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getAllocationsApi(assetId, limit, offset) {
  return api
    .get(`/asset_consumable/${assetId}/allocation`, {
      params: {
        offset: offset || 0,
        size: limit === undefined ? 1000 : limit,
      },
      notify: false,
    })
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformAllocation),
        total: data.totalCount,
      }
    })
}

export function createAllocationApi(assetId, data) {
  return api
    .post(`/asset_consumable/${assetId}/allocation`, transformAllocationForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('allocation'),
      }),
    })
    .then(transformAllocation)
}

export function updateAllocationApi(assetId, data) {
  return api
    .patch(
      `/asset_consumable/${assetId}/allocation/${data.id}`,
      transformAllocationForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('allocation'),
        }),
      }
    )
    .then(transformAllocation)
}

export function bulkDeleteApi(assetId, ids) {
  return api.delete(
    `/asset_consumable/${assetId}/allocation/bulk/delete`,
    {
      data: { objectIds: ids },
    },
    {
      message: __rootT('deleted_successfully', {
        resource: __rootTc('allocation'),
      }),
    }
  )
}
