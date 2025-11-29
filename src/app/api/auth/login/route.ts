import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Mock user storage (in-memory)
const mockUsers: Record<string, { id: string; username: string; password: string }> = {};

// Generate a secret key (in production, use environment variables)
const SECRET_KEY = process.env.JWT_SECRET || 'your-secret-key-keep-it-safe';

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    // Check if user exists in mock storage
    const user = Object.values(mockUsers).find(u => u.username === username && u.password === password);

    if (!user) {
      // If user doesn't exist, create a new one (for guest accounts)
      const newUser = {
        id: Date.now().toString(),
        username,
        password
      };
      mockUsers[newUser.id] = newUser;

      // Generate JWT token
      const token = jwt.sign({
        id: newUser.id,
        username: newUser.username
      }, SECRET_KEY, { expiresIn: '7d' });

      return NextResponse.json({ token, user: { id: newUser.id, username: newUser.username } });
    }

    // If user exists, generate JWT token
    const token = jwt.sign({
      id: user.id,
      username: user.username
    }, SECRET_KEY, { expiresIn: '7d' });

    return NextResponse.json({ token, user: { id: user.id, username: user.username } });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}