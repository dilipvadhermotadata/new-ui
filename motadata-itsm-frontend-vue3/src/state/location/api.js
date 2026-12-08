import api from '@api'
import SortBy from 'lodash/sortBy'
import { transformLocationRecursive, transformLocation } from '@data/location'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@data/qualification'
import { isLoggedIn } from '@utils/auth'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function getLocationsApi(archived = false, params = {}) {
  return api
    .get(`${portalPublicOrAdminPrefix(!isLoggedIn())}/location`, {
      params: {
        ...(archived ? { archived: true } : {}),
        ...params,
      },
      notify: false,
    })
    .then((data) => {
      return transformLocationRecursive(SortBy(data, (d) => d.node.objOrder))
    })
}

export function searchLocationsApi(
  { name, selectedName, isPublic, quals },
  limit,
  offset,
  params = {}
) {
  return api
    .post(
      `${portalPublicOrAdminPrefix(isPublic)}/location/search/byqual`,
      {
        ...(name || selectedName || quals
          ? {
              qualDetails: buildFlatQualificationStructure(
                [
                  name && buildNameFilterQuery(name),
                  selectedName && buildNameFilterQuery(selectedName),
                  ...(quals || []),
                ].filter(Boolean)
              ),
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
        items: SortBy(data.objectList || [], 'objOrder').map(transformLocation),
        total: data.totalCount,
      }
    })
}
