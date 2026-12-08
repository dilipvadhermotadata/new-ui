import BaseModule from '../baseModules'
import routes from './approval-routes'
import config from './config'

class ApprovalModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ApprovalModule
