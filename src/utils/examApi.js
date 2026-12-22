import { API_BASE_URL } from './feeApi';

async function examRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const examApi = {
  // Papers
  getPapers: () => examRequest('/api/exams/papers'),
  getPaper: (id) => examRequest(`/api/exams/papers/${id}`),
  createPaper: (body) => examRequest('/api/exams/papers', { method: 'POST', body: JSON.stringify(body) }),
  updatePaper: (id, body) => examRequest(`/api/exams/papers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  toggleManagerApproval: (id, isManagerApproved) =>
    examRequest(`/api/exams/papers/${id}/manager-approval`, {
      method: 'PATCH',
      body: JSON.stringify({ isManagerApproved })
    }),
  deletePaper: (id) => examRequest(`/api/exams/papers/${id}`, { method: 'DELETE' }),

  // Questions feeding
  addQuestions: (paperId, body) =>
    examRequest(`/api/exams/papers/${paperId}/questions`, { method: 'POST', body: JSON.stringify(body) }),
  updateQuestion: (paperId, qId, body) =>
    examRequest(`/api/exams/papers/${paperId}/questions/${qId}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteQuestion: (paperId, qId) =>
    examRequest(`/api/exams/papers/${paperId}/questions/${qId}`, { method: 'DELETE' }),
  clearAllQuestions: (paperId) =>
    examRequest(`/api/exams/papers/${paperId}/questions`, { method: 'DELETE' }),

  // File parsing (Excel & PDF)
  getSampleExcelUrl: () => `${API_BASE_URL}/api/exams/sample-excel`,
  parseExcelFile: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return examRequest('/api/exams/parse-excel', { method: 'POST', body: fd });
  },
  parsePdfFile: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return examRequest('/api/exams/parse-pdf', { method: 'POST', body: fd });
  },

  // Candidates, ID/Password & Center Manager Permissions
  getCandidates: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') qs.set(k, v);
    });
    const qStr = qs.toString();
    return examRequest(`/api/exams/candidates${qStr ? `?${qStr}` : ''}`);
  },
  getImportSources: () => examRequest('/api/exams/import-sources'),
  createCandidate: (body) =>
    examRequest('/api/exams/candidates', { method: 'POST', body: JSON.stringify(body) }),
  bulkImportCandidates: (body) =>
    examRequest('/api/exams/candidates/bulk-import', { method: 'POST', body: JSON.stringify(body) }),
  updateCandidate: (id, body) =>
    examRequest(`/api/exams/candidates/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  toggleCandidatePermission: (id, permissionGranted) =>
    examRequest(`/api/exams/candidates/${id}/permission`, {
      method: 'PATCH',
      body: JSON.stringify({ permissionGranted })
    }),
  bulkCandidatePermission: (body) =>
    examRequest('/api/exams/candidates/bulk-permission', { method: 'POST', body: JSON.stringify(body) }),
  resetCandidateAttempt: (id) =>
    examRequest(`/api/exams/candidates/${id}/reset`, { method: 'POST' }),
  deleteCandidate: (id) =>
    examRequest(`/api/exams/candidates/${id}`, { method: 'DELETE' }),
  bulkDeleteCandidates: (ids) =>
    examRequest('/api/exams/candidates/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) }),

  // Student Public Exam Session
  loginSession: (body) =>
    examRequest('/api/exams/session/login', { method: 'POST', body: JSON.stringify(body) }),
  checkSessionStatus: (candidateId) =>
    examRequest(`/api/exams/session/status/${candidateId}`),
  startSession: (candidateId) =>
    examRequest('/api/exams/session/start', { method: 'POST', body: JSON.stringify({ candidateId }) }),
  saveSessionProgress: (body) =>
    examRequest('/api/exams/session/save-progress', { method: 'POST', body: JSON.stringify(body) }),
  submitSession: (body) =>
    examRequest('/api/exams/session/submit', { method: 'POST', body: JSON.stringify(body) })
};
