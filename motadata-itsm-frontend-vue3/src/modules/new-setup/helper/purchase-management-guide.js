import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'purchase_management',
  title: __rootT('purchase_management_title'),
  description: __rootT('purchase_management_description'),
  icon: 'shopping-cart',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'customize_purchase_fields',
    title: __rootT('customize_purchase_fields_title'),
    shortDescription: __rootT('customize_purchase_fields_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_purchase_custom_fields_description'),
        route: `${routePrefix}/form/purchase`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/purchase-custom-fields`,
        level: 'basic_level',
        duration: { minutes: 4 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_address_fields_description'),
        route: `${routePrefix}/purchase-management/address`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/address`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
      {
        id: generateId(),
        description: __rootT('define_purchase_price_fields_description'),
        route: `${routePrefix}/form/purchase?fieldType=price`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/purchase-price-fields`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
      {
        id: generateId(),
        description: __rootT('configure_gl_code_description'),
        route: `${routePrefix}/purchase-management/gl-code`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/gl-code`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_cost_center_description'),
        route: `${routePrefix}/purchase-management/cost-center`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/cost-center`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'custom_purchase_logic',
    title: __rootT('custom_purchase_logic_title'),
    shortDescription: __rootT('custom_purchase_logic_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_purchase_custom_rules_description'),
        route: `${routePrefix}/custom-rules/?type=purchase`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/purchase-custom-rules`,
        level: 'intermediate_level',
        duration: { minutes: 9 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'customize_output_templates',
    title: __rootT('customize_output_templates_title'),
    shortDescription: __rootT('customize_output_templates_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_print_template_description'),
        route: `${routePrefix}/print-template/?type=purchase`,
        documentationLink: `${BASE_DOC_URL}/admin-section/purchase-management/print-template`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
      },
    ],
  },
]
