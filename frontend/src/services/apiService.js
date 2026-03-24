import { createHttpClient } from './httpClient.js';

const API_BASE_URL =
  typeof window !== 'undefined' && import.meta.env.VITE_API_URL
    ? import.meta.env.VITE_API_URL
    : 'http://localhost:3001/api';

const http = createHttpClient({ baseUrl: API_BASE_URL });

function sanitizeRef(ref) {
  return String(ref || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
}

function normalizeBookingLookupResponse(payload) {
  return {
    reference: payload.ref,
    status: payload.status,
    date: payload.date,
    slot: payload.slot,
    hairdresserId: payload.hairdresser_id || payload.hairdresserId,
    serviceId: payload.service_id || payload.serviceId,
  };
}

function normalizeBookingCreatePayload(input) {
  return {
    hairdresserId: input.hId,
    serviceId: input.svcId,
    date: input.date,
    slot: input.time,
    clientName: String(input.name || '').trim(),
    clientPhone: String(input.phone || '').trim() || null,
    clientEmail: String(input.email || '').trim() || null,
  };
}

export const apiService = {
  async adminLogin({ hairdresserId, pin }) {
    const payload = {
      hairdresserId: String(hairdresserId || '').trim().toLowerCase(),
      pin: String(pin || '').trim(),
    };

    return http.post('/auth/login', payload);
  },

  async adminLogout() {
    return http.post('/auth/logout');
  },

  async bookAppointment(bookingInput) {
    const payload = normalizeBookingCreatePayload(bookingInput);
    const result = await http.post('/bookings', payload);

    return {
      reference: result.ref,
      status: result.status,
      date: result.date,
      slot: result.slot,
    };
  },

  async getBookingByRef(reference) {
    const safeRef = sanitizeRef(reference);
    const result = await http.get(`/bookings/${safeRef}`);
    return normalizeBookingLookupResponse(result);
  },

  async cancelBooking(reference) {
    const safeRef = sanitizeRef(reference);
    return http.delete(`/bookings/${safeRef}`);
  },
};
