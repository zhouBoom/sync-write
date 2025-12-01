import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Mock user storage (shared with login API)
declare global {
  var users: { [key: string]: { id: string; username: string; email?: string; password: string } };
}

if (!global.users) {
  global.users = {};
}

export async function POST(request: NextRequest) {
  try {
    const { username, email, password } = await request.json();

    // Check if user already exists
    if (global.users[username]) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 400 });
    }

    // Create user
    const userId = Date.now().toString();
    global.users[username] = {
      id: userId,
      username,
      email,
      password,
    };

    return NextResponse.json({ message: '注册成功' }, { status: 201 });
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ error: '注册失败，请重试' }, { status: 500 });
  }
}