/**
 * Logger utility với database logging
 */

const SystemLogsDAL = require('../DAL/system-logs.dal')

// Global context để lưu thông tin request
let globalContext = {
  userId: null,
  companyId: null,
  requestId: null,
  ipAddress: null,
  userAgent: null
}

/**
 * Set global context cho logging
 */
function setContext(context) {
  globalContext = { ...globalContext, ...context }
}

/**
 * Get caller information (module, function, line)
 * Improved version to get more accurate caller information
 */
function getCallerInfo() {
  const stack = new Error().stack
  const lines = stack.split('\n')
  
  // Skip the first line (Error constructor)
  // Skip lines from logger module and internal Node.js modules
  let callerLine = ''
  for (let i = 2; i < lines.length; i++) {
    const line = lines[i].trim()
    
    // Skip lines from logger module and internal Node.js modules
    if (line.includes('logger.js') || 
        line.includes('node_modules') || 
        line.includes('internal/') ||
        line.includes('util.js') ||
        line.includes('async_hooks') ||
        line.includes('process.') ||
        line.includes('Function.') ||
        line.includes('Object.')) {
      continue
    }
    
    // Find line with file path and line number
    if (line.startsWith('at ') && line.includes(':')) {
      callerLine = line
      break
    }
  }
  
  // Parse caller line: "at FunctionName (filepath:line:column)" or "at filepath:line:column"
  const match = callerLine.match(/at\s+(.+?)\s+\((.+):(\d+):(\d+)\)/) || 
                callerLine.match(/at\s+(.+):(\d+):(\d+)/)
  
  if (match) {
    let functionName, filePath, lineNumber, columnNumber
    
    if (match.length === 5) {
      // Format: "at FunctionName (filepath:line:column)"
      [, functionName, filePath, lineNumber, columnNumber] = match
    } else {
      // Format: "at filepath:line:column"
      [, filePath, lineNumber, columnNumber] = match
      functionName = 'anonymous'
    }
    
    // Extract module name from file path
    const pathParts = filePath.split('/')
    const fileName = pathParts[pathParts.length - 1]
    const moduleName = fileName.replace('.js', '')
    
    // Clean function name (remove async wrapper and other prefixes)
    if (functionName.includes('async')) {
      functionName = functionName.replace(/^async\s+/, '')
    }
    if (functionName.includes('Promise.')) {
      functionName = functionName.replace(/^Promise\./, '')
    }
    
    // Get relative path from project root
    const projectRoot = process.cwd()
    const relativePath = filePath.replace(projectRoot, '').replace(/^\/+/, '')
    
    return {
      module: moduleName,
      function_name: functionName,
      file_path: relativePath,
      absolute_file_path: filePath,
      line_number: parseInt(lineNumber),
      column_number: parseInt(columnNumber)
    }
  }
  
  // Fallback: return basic info
  return {
    module: 'unknown',
    function_name: 'unknown',
    file_path: 'unknown',
    absolute_file_path: 'unknown',
    line_number: 0,
    column_number: 0
  }
}

/**
 * Debug function để test caller info
 */
function debugCallerInfo() {
  const callerInfo = getCallerInfo()
  console.log('=== CALLER INFO DEBUG ===')
  console.log('Module:', callerInfo.module)
  console.log('Function:', callerInfo.function_name)
  console.log('File Path:', callerInfo.file_path)
  console.log('Absolute File Path:', callerInfo.absolute_file_path)
  console.log('Line Number:', callerInfo.line_number)
  console.log('Column Number:', callerInfo.column_number)
  console.log('========================')
  return callerInfo
}

/**
 * Lưu log vào database
 */
async function saveToDatabase(level, message, additionalData = null) {
  try {
    const callerInfo = getCallerInfo()
    
    const logData = {
      level,
      message,
      module: callerInfo.module,
      function_name: callerInfo.function_name,
      file_path: callerInfo.file_path,
      line_number: callerInfo.line_number,
      user_id: globalContext.userId,
      company_id: globalContext.companyId,
      request_id: globalContext.requestId,
      ip_address: globalContext.ipAddress,
      user_agent: globalContext.userAgent,
      additional_data: additionalData
    }
    
    // Add stack trace for errors
    if (level === 'ERROR' && additionalData && additionalData.stack) {
      logData.stack_trace = additionalData.stack
    }
    
    // Add caller info to additional_data for debugging
    if (!logData.additional_data) {
      logData.additional_data = {}
    }
    logData.additional_data.caller_info = {
      absolute_file_path: callerInfo.absolute_file_path,
      column_number: callerInfo.column_number
    }
    
    await SystemLogsDAL.createLog(logData)
  } catch (error) {
    // Fallback to console if database logging fails
    console.error('[LOGGER ERROR] Failed to save log to database:', error.message)
  }
}

/**
 * Chuyển đổi Sequelize object thành plain object
 * @param {any} obj - Object cần chuyển đổi
 * @returns {object} - Plain object
 */
function toPlainObject(obj) {
  if (!obj) return obj
  
  // Nếu là Sequelize instance
  if (obj.toJSON && typeof obj.toJSON === 'function') {
    return obj.toJSON()
  }
  
  // Nếu là array
  if (Array.isArray(obj)) {
    return obj.map(item => toPlainObject(item))
  }
  
  // Nếu là object thường
  if (typeof obj === 'object') {
    return JSON.parse(JSON.stringify(obj))
  }
  
  return obj
}

/**
 * Log object thuần tú
 * @param {string} label - Label cho log
 * @param {any} obj - Object cần log
 */
function logPlain(label, obj) {
  console.log(label, toPlainObject(obj))
}

/**
 * Log object thuần tú với format đẹp
 * @param {string} label - Label cho log
 * @param {any} obj - Object cần log
 */
function logPretty(label, obj) {
  console.log(label, JSON.stringify(toPlainObject(obj), null, 2))
}

/**
 * Log error message
 * @param {string} message - Error message
 * @param {Error} error - Error object (optional)
 */
async function error(message, error = null) {
  const fullMessage = error ? `${message}: ${error.message || error}` : message
  
  console.error(`[ERROR] ${fullMessage}`)
  
  // Save to database
  await saveToDatabase('ERROR', message, error)
}

/**
 * Log warning message
 * @param {string} message - Warning message
 */
async function warn(message) {
  console.warn(`[WARN] ${message}`)
  
  // Save to database
  await saveToDatabase('WARN', message)
}

/**
 * Log info message
 * @param {string} message - Info message
 */
async function info(message) {
  console.info(`[INFO] ${message}`)
  
  // Save to database
  await saveToDatabase('INFO', message)
}

/**
 * Log debug message
 * @param {string} message - Debug message
 * @param {any} data - Additional data (optional)
 */
async function debug(message, data = null) {
  if (data) {
    console.log(`[DEBUG] ${message}:`, toPlainObject(data))
  } else {
    console.log(`[DEBUG] ${message}`)
  }
  
  // Save to database
  await saveToDatabase('DEBUG', message, data)
}

/**
 * Log success message
 * @param {string} message - Success message
 */
async function success(message) {
  console.log(`[SUCCESS] ${message}`)
  
  // Save to database
  await saveToDatabase('SUCCESS', message)
}

module.exports = {
  toPlainObject,
  logPlain,
  logPretty,
  error,
  warn,
  info,
  debug,
  success,
  setContext,
  debugCallerInfo
} 