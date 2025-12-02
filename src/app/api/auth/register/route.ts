import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcrypt';

// Mock user storage
const users: { [key: string]: { id: string; username: string; email: string; password: string } } = {};

export async function POST(request: NextRequest) {
  try {
    const { username, email, password } = await request.json();

    // Check if user already exists
    const existingUser = Object.values(users).find(
      user => user.username === username || user.email === email
    );

    if (existingUser) {
      return NextResponse.json({ error: '用户名或邮箱已存在' }, { status: 400 });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userId = Date.now().toString();
    users[username] = {
      id: userId,
      username,
      email,
      password: hashedPassword
    };

    return NextResponse.json({ message: '注册成功' }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: '注册失败，请重试' }, { status: 500 });
  }
}