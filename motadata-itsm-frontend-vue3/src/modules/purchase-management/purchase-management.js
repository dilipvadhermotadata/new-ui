import BaseModule from '../baseModules'
import routes from './purchase-management-routes'
import config from './config'

class PurchaseManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default PurchaseManagementModule
