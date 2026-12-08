import BaseModule from '../baseModules'
import routes from './contract-routes'
import config from './config'

class ContractsModule extends BaseModule {
  constructor() {
    super('contract', config)
    this.routes = routes
  }
}

export default ContractsModule
