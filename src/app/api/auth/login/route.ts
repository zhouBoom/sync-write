import { NextRequest, NextResponse } from 'next/server'
import { validateCredentials, createUser, findUserByUsername } from '@/lib/auth'
import { generateToken } from '@/lib/jwt'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()
    
    if (!username || !password) {
      return NextResponse.json(
        { error: '用户名和密码不能为空' },
        { status: 400 }
      )
    }
    
    // Try to validate existing user
    let user = validateCredentials(username, password)
    
    // If user doesn't exist, create new user with these credentials
    if (!user) {
      // Check if username already exists but with different password
      const existingUser = findUserByUsername(username)
      if (existingUser) {
        return NextResponse.json(
          { error: '用户名或密码错误' },
          { status: 401 }
        )
      }
      
      // Create new user
      user = createUser(username, password)
    }
    
    // Generate JWT token
    const token = await generateToken({
      id: user.id,
      username: user.username
    })
    
    return NextResponse.json({
      token,
      user: {
        id: user.id,
        username: user.username
      }
    })
    
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: '登录失败，请重试' },
      { status: 500 }
    )
  }
}