/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import axios, { AxiosError } from 'axios';

/**
 * Parse request body for different content types.
 * @param {*} rawData - The raw request data
 * @returns {Object|FormData} Parsed data
 */
function parseRequestBody(rawData) {
  if (!rawData) return {};
  if (typeof FormData !== 'undefined' && rawData instanceof FormData) {
    return rawData;
  }
  if (typeof rawData === 'string') {
    try {
      return JSON.parse(rawData);
    } catch {
      return {};
    }
  }
  return rawData;
}

/**
 * Build a mock Axios response object.
 * @param {Object} config - Request config
 * @param {*} data - Response data
 * @param {number} status - HTTP status code
 * @returns {Object} Axios response format
 */
function buildAxiosResponse(config, data, status = 200) {
  return {
    data,
    status,
    statusText: status === 201 ? 'Created' : 'OK',
    headers: { 'content-type': 'application/json' },
    config,
    request: {},
  };
}

/**
 * Create the axios client configured for the real backend.
 * Uses environment variable VITE_API_BASE_URL for the base URL.
 * Defaults to '/api' for development.
 */
const createApiClient = () => {
  // Get API base URL from environment, default to /api
  const getApiBaseUrl = () => {
    if (typeof import.meta !== 'undefined' && import.meta.env) {
      return import.meta.env.VITE_API_BASE_URL || '/api';
    }
    // For Node.js environments or tests
    const envUrl = process?.env?.VITE_API_BASE_URL;
    return envUrl || '/api';
  };

  const baseUrl = getApiBaseUrl();

  const axiosInstance = axios.create({
    baseURL: baseUrl,
    timeout: 15000,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });

  // Ensure any leftover simulation storage is cleared
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem('mashanet_dev_user');
  }

  // Response interceptor for error handling
  axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response) {
        const status = error.response.status;
        if (status === 401) {
          console.warn('[Axios] 401 Unauthorized - SSO authentication required');
        } else if (status === 403) {
          console.warn('[Axios] 403 Forbidden - Insufficient permissions');
        } else if (status === 404) {
          console.warn(`[Axios] 404 Not Found: ${error.config.url}`);
        } else if (status >= 500) {
          console.error('[Axios] Server error:', status, error.response?.data);
        }
      } else if (error.code === 'ECONNABORTED') {
        console.error('[Axios] Request timeout');
      } else if (error.code === 'ERR_NETWORK') {
        console.error('[Axios] Network error - is the backend running?');
      }
      return Promise.reject(error);
    }
  );

  return axiosInstance;
};

const apiClient = createApiClient();

// In-memory client cache with TTL (90s) for instant tab switching. Cleared on mutations or F5.
const screenCache = new Map();
const pendingScreens = new Map();
const SCREEN_CACHE_TTL_MS = 90 * 1000;

export const invalidateScreenCache = () => {
  screenCache.clear();
  pendingScreens.clear();
};

const compactViews = new Set([
  'home', 'bulletins', 'torah', 'hatmaa', 'tachkirim', 'segal', 'segal_commands',
  'asmachta', 'maarachot', 'contact', 'moreshet', 'tacharut', 'bikoret',
]);

/**
 * API service layer for the Mashanet frontend.
 * Provides typed methods for all backend endpoints.
 */
export const api = {
  // Raw axios instance for custom requests
  raw: apiClient,

  // Cache management
  invalidateCache: invalidateScreenCache,

  // ================= 1. AUTH (auth service) =================
  auth: {
    /**
     * Get current authenticated user info
     * @returns {Promise<{username: string, details: Object, roles: string[]}>}
     */
    async getMe() {
      const res = await apiClient.get('/auth/me');
      return res.data;
    },

    /**
     * Get all available roles
     * @returns {Promise<{uuid: string, role: string}[]>}
     */
    async getRoles() {
      const res = await apiClient.get('/auth/roles');
      return res.data;
    },

    /**
     * Get full user information including permissions
     * @returns {Promise<Object>} Complete user info
     */
    async getFullInfo() {
      const res = await apiClient.get('/auth/me/full');
      return res.data;
    },

    /**
     * Get user's roles (convenience method)
     * @returns {Promise<string[]>} Array of role names
     */
    async getUserRoles() {
      const res = await this.getMe();
      return res.roles || [];
    },

    /**
     * Check if current user has admin role (מנהלן)
     * @returns {Promise<boolean>}
     */
    async isAdmin() {
      const roles = await this.getUserRoles();
      return roles.includes('מנהלן');
    },

    /**
     * Check if current user has read-only role (deprecated)
     * @returns {Promise<boolean>}
     */
    async isReadOnly() {
      return false;
    },
  },

  // ================= 2. LOADER (screen loader service) =================
  loader: {
    /**
     * Read one screen, sharing only an identical in-flight request
     * @param {string} screenId - Screen identifier (e.g., 'home', 'torah', 'asmachta')
     * @param {Object} params - Additional query parameters
     * @param {boolean} bypassCache - Force fresh fetch
     * @returns {Promise<{screen: string, user: string, data: Object, lookups: Object}>}
     */
    async loadScreen(screenId, params = {}, bypassCache = false) {
      // Remove 'screen_' prefix if present (backend expects just 'home', not 'screen_home')
      const cleanScreenId = screenId.startsWith('screen_') ? screenId.slice(7) : screenId;
      const cacheKey = `${cleanScreenId}:${JSON.stringify(params)}`;
      const now = Date.now();

      if (!bypassCache) {
        const cached = screenCache.get(cacheKey);
        if (cached && now - cached.timestamp < SCREEN_CACHE_TTL_MS) {
          return cached.data;
        }
        if (pendingScreens.has(cacheKey)) {
          return pendingScreens.get(cacheKey);
        }
      }

      const prefix = compactViews.has(cleanScreenId) ? '/loader/view/' : '/loader/';
      const request = apiClient.get(prefix + encodeURIComponent(cleanScreenId), { params })
        .then(res => {
          screenCache.set(cacheKey, { data: res.data, timestamp: Date.now() });
          return res.data;
        });

      pendingScreens.set(cacheKey, request);
      try {
        return await request;
      } finally {
        if (pendingScreens.get(cacheKey) === request) pendingScreens.delete(cacheKey);
      }
    },

    /**
     * Load home screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadHome() {
      return this.loadScreen('home');
    },

    /**
     * Load torah screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadTorah() {
      return this.loadScreen('torah');
    },

    /**
     * Load asmachta screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadAsmachta() {
      return this.loadScreen('asmachta');
    },

    /**
     * Load maarachot screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadMaarachot() {
      return this.loadScreen('maarachot');
    },

    /**
     * Load bikoret screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadBikoret() {
      return this.loadScreen('bikoret');
    },

    /**
     * Load tachkirim screen data (legacy alias)
     * @returns {Promise<Object>}
     */
    async loadTachkirim() {
      return this.loadScreen('tachkirim');
    },
  },

  // ================= 3. CRUD (table CRUD service) =================
  crud: {
    async page(entity, params, signal) {
      const response = await apiClient.get(`/loader/table/${encodeURIComponent(entity)}`, { params, signal });
      return response.data;
    },

    /**
     * List records from a table
     * @param {string} entity - Table name
     * @param {Object} params - Query parameters for filtering
     * @returns {Promise<Object[]>} Array of records
     */
    async list(entity, params = {}) {
      const res = await apiClient.get(`/crud/${encodeURIComponent(entity)}`, { params });
      return res.data;
    },

    /**
     * Get a single record by UUID
     * @param {string} entity - Table name
     * @param {string} uuid - Record UUID
     * @returns {Promise<Object>} Record data
     */
    async getById(entity, uuid) {
      const res = await apiClient.get(`/crud/${encodeURIComponent(entity)}/${encodeURIComponent(uuid)}`);
      return res.data;
    },

    /**
     * Create a new record
     * @param {string} entity - Table name
     * @param {Object} payload - Record data
     * @returns {Promise<{status: string, uuid: string}>} Insert result
     */
    async create(entity, payload) {
      invalidateScreenCache();
      const res = await apiClient.post(`/crud/${encodeURIComponent(entity)}`, payload);
      return res.data;
    },

    /**
     * Update an existing record
     * @param {string} entity - Table name
     * @param {string} uuid - Record UUID
     * @param {Object} payload - Fields to update
     * @returns {Promise<{status: string}>} Update result
     */
    async update(entity, uuid, payload) {
      invalidateScreenCache();
      const res = await apiClient.patch(`/crud/${encodeURIComponent(entity)}/${encodeURIComponent(uuid)}`, payload);
      return res.data;
    },

    /**
     * Delete (soft delete) a record
     * @param {string} entity - Table name
     * @param {string} uuid - Record UUID
     * @returns {Promise<{status: string}>} Delete result
     */
    async delete(entity, uuid) {
      invalidateScreenCache();
      await apiClient.delete(`/crud/${encodeURIComponent(entity)}/${encodeURIComponent(uuid)}`);
      return true;
    },

    /**
     * Sync relations for many-to-many relationships
     * @param {string} relationTable - Junction table name
     * @param {string} parentKey - Parent column name
     * @param {string} parentUuid - Parent UUID
     * @param {string} targetKey - Target column name
     * @param {string[]} targetUuids - Array of target UUIDs
     * @returns {Promise<boolean>} Success status
     */
    async syncRelations(relationTable, parentKey, parentUuid, targetKey, targetUuids) {
      invalidateScreenCache();
      await apiClient.post(`/crud/${encodeURIComponent(relationTable)}/sync`, {
        parentKey,
        parentUuid,
        targetKey,
        targetUuids,
      });
      return true;
    },

    /**
     * Import league scores from Excel or CSV file
     * @param {File} file - Excel (.xlsx) or CSV file
     * @returns {Promise<{status: string, inserted: number, failed: number, errors: string[]}>}
     */
    async importLeagueScoresExcel(file) {
      invalidateScreenCache();
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiClient.post('/crud/league_scores/import_excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },
  },

  // ================= 4. FILE CRUD (file upload/download service) =================
  file: {
    /**
     * List files (wrapper for documents table)
     * @param {Object} params - Query parameters
     * @returns {Promise<Object[]>} Array of file records
     */
    async list(params = {}) {
      const res = await apiClient.get('/crud/documents', { params });
      return res.data;
    },

    /**
     * Get a single file record by UUID
     * @param {string} uuid - File UUID
     * @returns {Promise<Object>} File record
     */
    async getById(uuid) {
      const res = await apiClient.get(`/crud/documents/${encodeURIComponent(uuid)}`);
      return res.data;
    },

    /**
     * Upload a file
     * @param {File|Blob} file - File to upload
     * @param {Object} context - Upload context
     * @returns {Promise<{status: string, uuid: string, file_path: string}>} Upload result
     */
    async upload(file, context = {}) {
      const formData = new FormData();
      formData.append('file', file);
      if (context.entity) formData.append('entity', context.entity);
      if (context.entity_uuid) formData.append('entity_uuid', context.entity_uuid);
      if (context.username) formData.append('username', context.username);
      if (context.metadata) {
        formData.append('metadata', JSON.stringify(context.metadata));
      }

      const res = await apiClient.post('/crud_files', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },

    /**
     * Update file metadata
     * @param {string} uuid - File UUID
     * @param {Object} metadata - New metadata
     * @returns {Promise<{status: string}>} Update result
     */
    async updateMetadata(uuid, metadata) {
      const formData = new FormData();
      formData.append('metadata', JSON.stringify(metadata));
      const res = await apiClient.patch(`/crud_files/${encodeURIComponent(uuid)}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data;
    },

    /**
     * Delete a file record
     * @param {string} uuid - File UUID
     * @returns {Promise<boolean>} Success status
     */
    async delete(uuid) {
      await apiClient.delete(`/crud_files/${encodeURIComponent(uuid)}`);
      return true;
    },

    /**
     * Get preview URL for a file
     * @param {string} filePath - File path from database
     * @returns {string} Download URL
     */
    getPreviewUrl(filePath) {
      // For preview, we use the download endpoint
      // The backend handles preview vs download based on file extension
      return this.getDownloadUrl(filePath);
    },

    /**
     * Get download URL for a file
     * @param {string} filePath - File path from database
     * @returns {string} Download URL
     */
    getDownloadUrl(filePath) {
      if (!filePath) return '';
      if (
        filePath.startsWith('http://') ||
        filePath.startsWith('https://') ||
        filePath.startsWith('blob:')
      ) {
        return filePath;
      }
      const clean = filePath.replace(/^\/+/, '');
      if (clean.startsWith('api/crud_files/')) {
        return `/${clean}`;
      }
      if (
        clean.startsWith('assets/') ||
        clean.startsWith('css/') ||
        clean.startsWith('fonts/') ||
        clean.startsWith('img/')
      ) {
        return `/${clean}`;
      }
      return `/api/crud_files/${encodeURIComponent(clean)}`;
    },

    /**
     * Download a file directly
     * @param {string} uuid - File UUID
     * @param {boolean} download - Force download instead of preview
     * @returns {Promise<Blob>} File blob
     */
    async download(uuid, download = true) {
      const res = await apiClient.get(`/crud_files/${encodeURIComponent(uuid)}`, {
        params: { download: download ? 1 : 0 },
        responseType: 'blob',
      });
      return res;
    },
  },

  // ================= 5. SEARCH (global search service) =================
  search: {
    /**
     * Query the global search index
     * @param {string} searchTerm - Search query
     * @returns {Promise<Object[]>} Search results array
     */
    async query(searchTerm, signal) {
      if (!searchTerm || !searchTerm.trim()) return [];
      const res = await apiClient.get('/search', { params: { q: searchTerm }, signal });
      if (Array.isArray(res.data)) return res.data;
      if (Array.isArray(res.data?.results)) return res.data.results;
      if (Array.isArray(res.data?.items)) return res.data.items;
      return [];
    },
  },

  // ================= 6. USAGE & ACTIVITY LOGS =================
  activity: {
    /**
     * Log user activity (session_start | page_view | session_end)
     * @param {string} actionType - 'session_start' | 'page_view' | 'session_end'
     * @param {string} pageName - Page / view identifier
     * @param {string} details - Optional metadata
     * @param {Object} extra - Extra attributes like session_id, duration_seconds
     */
    async log(actionType, pageName = '', details = '', extra = {}) {
      try {
        const res = await apiClient.post('/auth/activity', {
          action_type: actionType,
          page_name: pageName,
          details,
          ...extra,
        });
        return res.data;
      } catch {
        // Logging should be non-blocking for user experience
        return null;
      }
    },

    /**
     * Get recent activity logs for auditing
     * @param {number} limit - Maximum rows to retrieve
     */
    async getRecent(limit = 100) {
      const res = await apiClient.get('/auth/activity', { params: { limit } });
      return res.data;
    },
  },
};

export default apiClient;
