import BaseModule from '../baseModules'
import routes from './my-approval-routes'
import config from './config'

class MyApprovalModule extends BaseModule {
  constructor() {
    super('my-approval', config)
    this.routes = routes
  }
}

export default MyApprovalModule
