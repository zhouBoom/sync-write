import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Mock user storage
const users: { [key: string]: { id: string; username: string; password: string } } = {};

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
    if (users[username] && users[username].password === password) {
      // Generate JWT token
      const token = jwt.sign(
        { id: users[username].id, username: users[username].username },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '7d' }
      );

      return NextResponse.json({ token });
    } else {
      // If user doesn't exist, create a new one (for guest users)
      const userId = Date.now().toString();
      users[username] = {
        id: userId,
        username,
        password,
      };

      // Generate JWT token
      const token = jwt.sign(
        { id: userId, username },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '7d' }
      );

      return NextResponse.json({ token });
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}