export interface GuestCredentials {
  username: string
  password: string
}

const CREDENTIALS_STORAGE_KEY = 'syncwrite_guest_credentials'

/**
 * Generate random string
 */
function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * Generate random 4-digit number
 */
function generateRandomDigits(length: number): string {
  let result = ''
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10).toString()
  }
  return result
}

/**
 * Generate guest credentials
 */
export function generateGuestCredentials(): GuestCredentials {
  const randomDigits = generateRandomDigits(4)
  const username = `guest_${randomDigits}`
  const password = generateRandomString(12)
  
  return { username, password }
}

/**
 * Get existing credentials from localStorage or generate new ones
 */
export function getOrCreateGuestCredentials(): GuestCredentials {
  // Check if credentials already exist in localStorage
  const existingCredentials = localStorage.getItem(CREDENTIALS_STORAGE_KEY)
  
  if (existingCredentials) {
    try {
      return JSON.parse(existingCredentials)
    } catch (error) {
      console.error('Failed to parse stored credentials:', error)
      // If parsing fails, generate new credentials
    }
  }
  
  // Generate new credentials
  const newCredentials = generateGuestCredentials()
  
  // Store in localStorage
  try {
    localStorage.setItem(CREDENTIALS_STORAGE_KEY, JSON.stringify(newCredentials))
  } catch (error) {
    console.error('Failed to store credentials:', error)
  }
  
  return newCredentials
}

/**
 * Clear stored credentials (useful for testing)
 */
export function clearGuestCredentials(): void {
  try {
    localStorage.removeItem(CREDENTIALS_STORAGE_KEY)
  } catch (error) {
    console.error('Failed to clear credentials:', error)
  }
}

/**
 * Check if credentials exist in localStorage
 */
export function hasGuestCredentials(): boolean {
  return localStorage.getItem(CREDENTIALS_STORAGE_KEY) !== null
}