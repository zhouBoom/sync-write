import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Generate a secret key (in production, use environment variables)
const SECRET_KEY = process.env.JWT_SECRET || 'your-secret-key-keep-it-safe';

export async function GET(request: Request) {
  try {
    // Get token from headers
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.split(' ')[1];

    // Verify token
    const decoded = jwt.verify(token, SECRET_KEY) as { id: string; username: string };

    // Return user information
    return NextResponse.json({ id: decoded.id, username: decoded.username });
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
  }
}