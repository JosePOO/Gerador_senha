export interface PasswordOptions {
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
}

export function generatePassword(options: PasswordOptions): string {
  let charset = '';
  if (options.includeUppercase) charset += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (options.includeLowercase) charset += 'abcdefghijklmnopqrstuvwxyz';
  if (options.includeNumbers) charset += '01234789'; // excluding ambiguous chars like 5, 6 for simplicity, or just include all: '0123456789'
  // Let's use standard numbers
  charset = charset.replace('01234789', ''); 
  if (options.includeNumbers) charset += '0123456789';
  if (options.includeSymbols) charset += '!@#$%^&*()_+~`|}{[]:;?><,./-=';

  if (!charset) return '';

  let tempPassword = '';
  // Ensure at least one character of each selected type if possible
  if (options.includeUppercase) tempPassword += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)];
  if (options.includeLowercase) tempPassword += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)];
  if (options.includeNumbers) tempPassword += '0123456789'[Math.floor(Math.random() * 10)];
  if (options.includeSymbols) tempPassword += '!@#$%^&*()_+~`|}{[]:;?><,./-='[Math.floor(Math.random() * 28)];

  for (let i = tempPassword.length; i < options.length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    tempPassword += charset[randomIndex];
  }

  // Shuffle the password
  return tempPassword.split('').sort(() => 0.5 - Math.random()).join('');
}

export function evaluateStrength(password: string): { score: number; label: string; color: string } {
  let score = 0;
  if (!password) return { score: 0, label: '', color: 'transparent' };

  if (password.length > 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) return { score, label: 'Fraca', color: '#ff4d4f' }; // Red
  if (score <= 4) return { score, label: 'Média', color: '#faad14' }; // Yellow
  return { score, label: 'Forte', color: '#52c41a' }; // Green
}
