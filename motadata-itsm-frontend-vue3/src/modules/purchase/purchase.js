import BaseModule from '../baseModules'
import routes from './purchase-routes'
import config from './config'

class PurchaseModule extends BaseModule {
  constructor() {
    super('purchase', config)
    this.routes = routes
  }
}

export default PurchaseModule
