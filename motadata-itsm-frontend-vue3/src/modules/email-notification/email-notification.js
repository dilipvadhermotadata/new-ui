import BaseModule from '../baseModules'
import routes from './email-notification-routes'
import config from './config'

class EmailNotificationModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default EmailNotificationModule
