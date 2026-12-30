import api from './api';

/**
 * Policy Service
 * Privacy Policy / Terms & Conditions (HTML content shown in the app and website)
 */
export const policyService = {
  getAll: () => api.get('/policy'),
  save: (type, data) => api.put(`/policy/${type}`, data),
  getSupport: () => api.get('/policy/support-contact'),
  saveSupport: (data) => api.put('/policy/support-contact', data)
};

export default policyService;
