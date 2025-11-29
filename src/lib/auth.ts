export interface User {
  id: string
  username: string
  password: string
  createdAt: Date
}

// Mock in-memory user storage
const users = new Map<string, User>()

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
export function generateGuestCredentials(): { username: string; password: string } {
  const randomDigits = generateRandomDigits(4)
  const username = `guest_${randomDigits}`
  const password = generateRandomString(12)
  
  return { username, password }
}

/**
 * Create a new user
 */
export function createUser(username: string, password: string): User {
  const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  const user: User = {
    id,
    username,
    password,
    createdAt: new Date()
  }
  
  users.set(id, user)
  return user
}

/**
 * Find user by username
 */
export function findUserByUsername(username: string): User | undefined {
  return Array.from(users.values()).find(user => user.username === username)
}

/**
 * Find user by ID
 */
export function findUserById(id: string): User | undefined {
  return users.get(id)
}

/**
 * Validate user credentials
 */
export function validateCredentials(username: string, password: string): User | null {
  const user = findUserByUsername(username)
  if (user && user.password === password) {
    return user
  }
  return null
}