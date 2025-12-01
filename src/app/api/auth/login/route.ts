import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

// Import shared users storage from register route
import { users } from '../register/route';

// Generate a random 12-character password
const generatePassword = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let password = '';
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    // Check if user exists
    if (users[username]) {
      const passwordMatch = await bcrypt.compare(password, users[username].password);
      
      if (passwordMatch) {
      // Generate JWT token
      const token = jwt.sign(
        { id: users[username].id, username: users[username].username },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '7d' }
      );

        return NextResponse.json({ token });
      }
    }
    
    // If user doesn't exist or password doesn't match, return error
    return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
  } catch (error) {
      console.error('Login error:', error);
      return NextResponse.json({ error: '登录失败，请重试' }, { status: 500 });
  }
}