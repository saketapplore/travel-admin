import api from './api';

/**
 * Booking Service
 * Handles all booking-related API calls
 */
export const bookingService = {
  getAll: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page);
    if (params.limit) queryParams.append('limit', params.limit);
    if (params.search) queryParams.append('search', params.search);
    if (params.status) queryParams.append('status', params.status);
    if (params.paymentStatus) queryParams.append('paymentStatus', params.paymentStatus);
    if (params.bookingType) queryParams.append('bookingType', params.bookingType);
    const queryString = queryParams.toString();
    return api.get(`/bookings${queryString ? `?${queryString}` : ''}`);
  },
  getById: (id) => api.get(`/bookings/${id}`),
  getBookingDocuments: (bookingId) => api.get(`/bookings/${bookingId}/documents`),
  create: (data) => api.post('/bookings', data),
  update: (id, data) => api.put(`/bookings/${id}`, data),
  delete: (id) => api.delete(`/bookings/${id}`),
  generateVoucher: (id) => api.post(`/bookings/${id}/generate-voucher`),
  syncFromTBO: (id) => api.post(`/bookings/${id}/sync-from-tbo`),

  // Paid return trips that were only partly ticketed (e.g. the return flight failed).
  getPartialReturns: ({ filter = 'needs_action', page = 1, limit = 20 } = {}) =>
    api.get(`/bookings/partial-returns?filter=${filter}&page=${page}&limit=${limit}`),
  // kind: 'inbound_only' (refund the return leg) | 'full' (nothing ticketed). Omit to use the automatic plan.
  refundPartialReturn: (id, kind) =>
    api.post(`/bookings/partial-returns/${id}/refund`, kind ? { kind } : {})
};

export default bookingService;
