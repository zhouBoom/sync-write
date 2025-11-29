export const generateUsername = (): string => {
  const randomDigits = Math.floor(1000 + Math.random() * 9000); // Generate 4 random digits
  return `guest_${randomDigits}`;
};

export const generatePassword = (length: number = 12): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};