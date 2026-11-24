const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
};

export const logger = {
  info: (msg: string, ...args: any[]) => {
    const time = new Date().toLocaleTimeString();
    console.log(`${colors.dim}[${time}]${colors.reset} ${colors.cyan}ℹ [INFO]${colors.reset} ${msg}`, ...args);
  },
  success: (msg: string, ...args: any[]) => {
    const time = new Date().toLocaleTimeString();
    console.log(`${colors.dim}[${time}]${colors.reset} ${colors.green}✔ [SUCCESS]${colors.reset} ${msg}`, ...args);
  },
  warn: (msg: string, ...args: any[]) => {
    const time = new Date().toLocaleTimeString();
    console.warn(`${colors.dim}[${time}]${colors.reset} ${colors.yellow}⚠ [WARN]${colors.reset} ${msg}`, ...args);
  },
  error: (msg: string, ...args: any[]) => {
    const time = new Date().toLocaleTimeString();
    console.error(`${colors.dim}[${time}]${colors.reset} ${colors.red}✖ [ERROR]${colors.reset} ${msg}`, ...args);
  },
};
