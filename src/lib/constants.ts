/**
 * Application Constants - Configuration and API Endpoints
 * 
 * Centralized configuration file containing API endpoints,
 * polling intervals, wizard steps, and other application
 * constants used throughout the codebase.
 * 
 * @responsibilities
 * - Defines API endpoint URLs for all services
 * - Sets polling intervals for job status checking
 * - Configures wizard step definitions
 * - Provides timeout and retry configurations
 * - Centralizes environment-dependent settings
 */

import { 
  Globe, 
  Building2, 
  Target, 
  Camera, 
  Loader2, 
  CheckCircle2 
} from 'lucide-react';

// API Endpoints
export const API_ENDPOINTS = {
  CAPTURE: '/api/capture',
  CAPTURE_SAVE: '/api/capture/save',
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    UPDATE: '/api/auth/me',
  },
} as const;

// Wizard Steps with Icon Components
export const WIZARD_STEPS = [
  { id: 1, title: 'Website', icon: Globe },
  { id: 2, title: 'Organisation', icon: Building2 },
  { id: 3, title: 'Site purpose', icon: Target },
  { id: 4, title: 'Capture', icon: Camera },
  { id: 5, title: 'Review', icon: CheckCircle2 },
  { id: 6, title: 'Analysis', icon: Loader2 },
  { id: 7, title: 'Results', icon: CheckCircle2 }
] as const;

/** localStorage: the address typed on the home page, for the first analysis */
export const PENDING_URL_KEY = 'vuxi_pending_url';

// Validation
export const URL_VALIDATION = {
  DOMAIN_REGEX: /^[a-zA-Z0-9.-]+$/,
  MIN_DOMAIN_PARTS: 2,
} as const;

// Polling Intervals
export const POLLING_INTERVALS = {
  CAPTURE_JOB: 2000,
  ANALYSIS_JOB: 2000,
} as const;

// File Upload
export const FILE_UPLOAD = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
} as const;