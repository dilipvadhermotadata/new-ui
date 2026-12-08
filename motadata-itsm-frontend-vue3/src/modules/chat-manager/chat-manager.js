import BaseModule from '../baseModules'
import Routes from './chat-manager-routes.js'
import configs from './config'

class ChatManagerModule extends BaseModule {
  constructor(config = configs) {
    super(config.name, config)
    this.routes = Routes
  }
}

export default ChatManagerModule
