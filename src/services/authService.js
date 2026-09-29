import api from './api';

/**
 * Authentication Service
 * Handles all authentication-related API calls
 */
export const authService = {
  login: (credentials) => api.post('/login', credentials),
  // Super Admin only: emails a 6-digit OTP, then verifies it while setting a new password.
  forgotPassword: (email) => api.post('/forgot-password', { email }),
  resetPassword: ({ email, otp, newPassword }) =>
    api.post('/reset-password', { email, otp, newPassword }),
  logout: () => api.post('/logout'),
  getCurrentUser: () => api.get('/me')
};

export default authService;
