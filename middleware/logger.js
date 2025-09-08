const axios = require('axios');

const LOG_API_URL = process.env.LOG_API_URL || 'http://20.244.56.144/evaluation-service/logs';
const LOG_API_TOKEN = process.env.LOG_API_TOKEN || '';

const VALID_STACKS = ['backend', 'frontend'];
const VALID_LEVELS = ['debug', 'info', 'warn', 'error', 'fatal'];
const VALID_BACKEND_PACKAGES = [
  'cache', 'controller', 'cron_job', 'db', 'domain',
  'handler', 'repository', 'route', 'service'
];
const VALID_FRONTEND_PACKAGES = [
  'api', 'component', 'hook', 'page', 'state', 'style'
];
const VALID_COMMON_PACKAGES = ['auth', 'config', 'middleware', 'utils'];

function isValidPackage(stack, pkg) {
  if (VALID_COMMON_PACKAGES.includes(pkg)) return true;
  if (stack === 'backend' && VALID_BACKEND_PACKAGES.includes(pkg)) return true;
  if (stack === 'frontend' && VALID_FRONTEND_PACKAGES.includes(pkg)) return true;
  return false;
}

async function log(stack, level, pkg, message) {
  if (!VALID_STACKS.includes(stack)) {
    throw new Error(`Invalid stack: ${stack}`);
  }
  if (!VALID_LEVELS.includes(level)) {
    throw new Error(`Invalid level: ${level}`);
  }
  if (!isValidPackage(stack, pkg)) {
    throw new Error(`Invalid package: ${pkg} for stack: ${stack}`);
  }
  if (!message || typeof message !== 'string') {
    throw new Error('Message must be a non-empty string');
  }

  const payload = { stack, level, package: pkg, message };

  const headers = { 'Content-Type': 'application/json' };
  if (LOG_API_TOKEN) headers['Authorization'] = `Bearer ${LOG_API_TOKEN}`;

  try {
    const resp = await axios.post(LOG_API_URL, payload, { headers, timeout: 5000 });
    return resp.data;
  } catch (err) {
    throw new Error(`Logging API call failed: ${err.message}`);
  }
}

function requestLoggerMiddleware(options = {}) {
  const stack = options.stack || 'backend';
  const pkg = options.pkg || 'middleware';

  return async function (req, res, next) {
    const message = `${req.method} ${req.originalUrl} from ${req.ip || req.connection?.remoteAddress || 'unknown'}`;
    log(stack, 'info', pkg, message).catch(e => {
      console.error('Logging failed:', e.message);
    });
    next();
  };
}

module.exports = { log, requestLoggerMiddleware, VALID_STACKS, VALID_LEVELS };
