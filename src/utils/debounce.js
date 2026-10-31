/**
 * Debounce utility for optimizing API calls
 */

/**
 * Create a debounced function
 * @param {Function} func - Function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, delay = 300) {
  let timeoutId = null

  return function debounced(...args) {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    timeoutId = setTimeout(() => {
      func.apply(this, args)
      timeoutId = null
    }, delay)
  }
}

/**
 * Create a debounced async function
 * @param {Function} func - Async function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced async function
 */
export function debounceAsync(func, delay = 300) {
  let timeoutId = null
  let lastPromise = null

  return function debounced(...args) {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }

    return new Promise((resolve, reject) => {
      timeoutId = setTimeout(async () => {
        try {
          const result = await func.apply(this, args)
          lastPromise = Promise.resolve(result)
          resolve(result)
        } catch (error) {
          lastPromise = Promise.reject(error)
          reject(error)
        }
        timeoutId = null
      }, delay)
    })
  }
}

/**
 * Create a throttled function
 * @param {Function} func - Function to throttle
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, delay = 300) {
  let lastCall = 0

  return function throttled(...args) {
    const now = Date.now()
    if (now - lastCall >= delay) {
      lastCall = now
      func.apply(this, args)
    }
  }
}

export default {
  debounce,
  debounceAsync,
  throttle,
}
