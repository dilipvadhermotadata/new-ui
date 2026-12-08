import BaseModule from '../baseModules'
import routes from './contract-management-routes'
import config from './config'

class ContractManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ContractManagementModule
