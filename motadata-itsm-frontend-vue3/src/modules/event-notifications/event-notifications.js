import BaseModule from '../baseModules'
import routes from './event-notifications-routes'
import config from './config'

class EventNotificationsModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default EventNotificationsModule
