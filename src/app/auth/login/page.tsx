'use client';

import React from 'react';

export default function LoginPage() {
  const [credentials, setCredentials] = React.useState({ username: '', password: '' });
  const [token, setToken] = React.useState('');
  const [user, setUser] = React.useState<{ id: string; username: string } | null>(null);

  // Generate random guest credentials
  React.useEffect(() => {
    // Check if credentials exist in localStorage
    const savedCredentials = localStorage.getItem('guestCredentials');
    if (savedCredentials) {
      setCredentials(JSON.parse(savedCredentials));
    } else {
      // Generate new credentials
      const randomUsername = `guest_${Math.floor(1000 + Math.random() * 9000)}`;
      const randomPassword = generatePassword();
      const newCredentials = { username: randomUsername, password: randomPassword };
      setCredentials(newCredentials);
      localStorage.setItem('guestCredentials', JSON.stringify(newCredentials));
    }

    // Check if token exists in localStorage
    const savedToken = localStorage.getItem('token');
    if (savedToken) {
      setToken(savedToken);
      // Fetch user info
      fetchUserInfo(savedToken);
    }
  }, []);

  // Generate random 12-character password
  const generatePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  // Fetch user info from /api/auth/me
  const fetchUserInfo = async (token: string) => {
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      }
    } catch (error) {
      console.error('Error fetching user info:', error);
    }
  };

  // Handle login form submission
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (response.ok) {
        const data = await response.json();
        setToken(data.token);
        localStorage.setItem('token', data.token);
        fetchUserInfo(data.token);
        // Redirect to homepage after login
        window.location.href = '/';
      }
    } catch (error) {
      console.error('Login error:', error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full space-y-8 px-4">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            登录到您的账户
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            或者{' '}
            <a href="/auth/register" className="font-medium text-indigo-600 hover:text-indigo-500">
              创建新账户
            </a>
          </p>
        </div>

        {/* Display guest credentials */}
        <div className="bg-gray-100 p-4 rounded-md">
          <h3 className="text-sm font-medium text-gray-700 mb-2">自动生成的访客凭证:</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-gray-500">用户名:</label>
              <p className="text-sm font-medium text-gray-900">{credentials.username}</p>
            </div>
            <div>
              <label className="text-xs text-gray-500">密码:</label>
              <p className="text-sm font-medium text-gray-900">{credentials.password}</p>
            </div>
          </div>
        </div>

        {token && user ? (
          <div className="bg-green-50 p-4 rounded-md">
            <h3 className="text-sm font-medium text-green-700 mb-2">已登录!</h3>
            <p className="text-sm text-green-800">欢迎回来, {user.username}</p>
          </div>
        ) : (
          <form className="mt-8 space-y-6" onSubmit={handleLogin} method="POST">
            <div className="rounded-md shadow-sm -space-y-px">
              <div>
                <label htmlFor="username" className="sr-only">
                  用户名
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="用户名"
                  defaultValue={credentials.username}
                />
              </div>
              <div>
                <label htmlFor="password" className="sr-only">
                  密码
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm"
                  placeholder="密码"
                  defaultValue={credentials.password}
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                  记住我
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-indigo-600 hover:text-indigo-500">
                  忘记密码？
                </a>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out"
              >
                <span className="absolute left-0 inset-y-0 flex items-center pl-3">
                  <svg
                    className="h-5 w-5 text-indigo-500 group-hover:text-indigo-400"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                登录
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}