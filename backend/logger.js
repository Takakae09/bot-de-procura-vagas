const EventEmitter = require('events');

class BotLogger extends EventEmitter {
  constructor() {
    super();
    this.logs = [];
    this.maxLogs = 100;
  }

  log(message, type = 'info') {
    const logEntry = {
      timestamp: new Date().toISOString(),
      message,
      type // 'info', 'success', 'warning', 'error', 'system'
    };

    console.log(`[BOT][${type.toUpperCase()}] ${message}`);

    this.logs.push(logEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift(); // Remove o log mais antigo se ultrapassar o limite
    }

    this.emit('log', logEntry);
  }

  getLogs() {
    return this.logs;
  }

  clear() {
    this.logs = [];
    this.emit('clear');
  }
}

const botLogger = new BotLogger();
module.exports = botLogger;
