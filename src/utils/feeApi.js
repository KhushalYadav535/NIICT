export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.MODE === 'production'
    ? 'https://niictbackend.onrender.com'
    : 'http://localhost:5000');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const feeApi = {
  getSummary: () => request('/api/fees/summary'),
  getCourses: () => request('/api/fees/courses'),
  createCoursePlan: (body) => request('/api/fees/courses', { method: 'POST', body: JSON.stringify(body) }),
  updateCoursePlan: (id, body) => request(`/api/fees/courses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCoursePlan: (id) => request(`/api/fees/courses/${id}`, { method: 'DELETE' }),

  getUnlinkedAdmissions: () => request('/api/fees/unlinked-admissions'),
  lookupStudents: (q) => request(`/api/fees/lookup?q=${encodeURIComponent(q || '')}`),

  getStudents: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return request(`/api/fees/students${query ? `?${query}` : ''}`);
  },
  getStudentDetail: (id) => request(`/api/fees/students/${id}`),
  createStudent: (body) => request('/api/fees/students', { method: 'POST', body: JSON.stringify(body) }),
  updateStudent: (id, body) => request(`/api/fees/students/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteStudent: (id) => request(`/api/fees/students/${id}`, { method: 'DELETE' }),
  toggleBooksIssued: (id, body) => request(`/api/fees/students/${id}/books`, { method: 'PATCH', body: JSON.stringify(body) }),
  addExtraMonth: (id, body = {}) => request(`/api/fees/students/${id}/add-month`, { method: 'POST', body: JSON.stringify(body) }),
  collectFee: (id, body) => request(`/api/fees/students/${id}/collect`, { method: 'POST', body: JSON.stringify(body) }),
  quickCollectLedger: (body) =>
    request('/api/fees/ledger/quick-collect', { method: 'POST', body: JSON.stringify(body) }),
  collectCombinedDue: (id, body) =>
    request(`/api/fees/students/${id}/collect-combined`, { method: 'POST', body: JSON.stringify(body) }),
  updateStudentBillingStatus: (id, billingStatus) =>
    request(`/api/fees/students/${id}/billing-status`, {
      method: 'PATCH',
      body: JSON.stringify({ billingStatus })
    }),

  getBillingSettings: () => request('/api/fees/billing-settings'),
  updateBillingSettings: (body) =>
    request('/api/fees/billing-settings', { method: 'PUT', body: JSON.stringify(body) }),
  getMonthlyDues: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return request(`/api/fees/monthly-dues${query ? `?${query}` : ''}`);
  },
  generateMonthlyDues: (body = {}) =>
    request('/api/fees/monthly-dues/generate', { method: 'POST', body: JSON.stringify(body) }),

  getReceipts: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return request(`/api/fees/receipts${query ? `?${query}` : ''}`);
  },
  getReceiptDetail: (id) => request(`/api/fees/receipts/${id}`),
  createReceipt: (body) => request('/api/fees/receipts', { method: 'POST', body: JSON.stringify(body) }),
  updateReceipt: (id, body) => request(`/api/fees/receipts/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteReceipt: (id) => request(`/api/fees/receipts/${id}`, { method: 'DELETE' }),
  bulkDeleteReceipts: (ids) =>
    request('/api/fees/receipts/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    }),
  cancelReceipt: (id, reason) =>
    request(`/api/fees/receipts/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    }),

  getInvoices: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return request(`/api/fees/invoices${query ? `?${query}` : ''}`);
  },
  createInvoice: (body) => request('/api/fees/invoices', { method: 'POST', body: JSON.stringify(body) }),
  updateInvoice: (id, body) => request(`/api/fees/invoices/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteInvoice: (id) => request(`/api/fees/invoices/${id}`, { method: 'DELETE' }),
  bulkDeleteInvoices: (ids) =>
    request('/api/fees/invoices/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids })
    }),
  payInvoice: (id, body) => request(`/api/fees/invoices/${id}/pay`, { method: 'POST', body: JSON.stringify(body) }),
  cancelInvoice: (id, reason) =>
    request(`/api/fees/invoices/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    }),
  batchGenerateInvoices: (body) =>
    request('/api/fees/invoices/batch-generate', { method: 'POST', body: JSON.stringify(body) }),

  getEnquiries: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return request(`/api/enquiries${query ? `?${query}` : ''}`);
  },
  getEnquiryById: (id) => request(`/api/enquiries/${id}`),
  createEnquiry: (body) => request('/api/enquiries', { method: 'POST', body: JSON.stringify(body) }),
  updateEnquiry: (id, body) => request(`/api/enquiries/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteEnquiry: (id) => request(`/api/enquiries/${id}`, { method: 'DELETE' })
};
