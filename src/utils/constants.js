// API Configuration
export const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api/auth';
export const INVENTORY_API_BASE_URL = 'http://localhost:8080/api/inventory';

// User Roles - Updated to match backend
export const USER_ROLES = {
  ADMIN: 'ROLE_ADMIN',
  RECEPTIONIST: 'ROLE_RECEPTIONIST',
  ACCOUNTANT: 'ROLE_ACCOUNTANT',
  CLIENT: 'ROLE_CLIENT',
  PRODUCTION_MGT: 'ROLE_PRODUCTION_MGT',
  STOCK_MGT: 'ROLE_STOCK_MGT'
};

// Role Display Names
export const ROLE_DISPLAY_NAMES = {
  [USER_ROLES.ADMIN]: 'Admin',
  [USER_ROLES.RECEPTIONIST]: 'Receptionist',
  [USER_ROLES.ACCOUNTANT]: 'Accountant',
  [USER_ROLES.CLIENT]: 'Client',
  [USER_ROLES.PRODUCTION_MGT]: 'Production Manager',
  [USER_ROLES.STOCK_MGT]: 'Stock Manager'
};

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user'
};

// Route Paths
export const ROUTES = {
  LOGIN: '/login',
  SIGNUP: '/signup',
  FORGOT_PASSWORD: '/forgot-password',
  CHANGE_PASSWORD: '/change-password',
  COMPLETE_PROFILE: '/complete-profile',
  DASHBOARD: '/dashboard',
  USERS: '/users',
  SUPPLIERS: '/suppliers',
  COILS: '/coils',
  PRODUCTION: '/production',
  NOTIFICATIONS: '/notifications',
  SETTINGS: '/settings'
};

// Password Requirements
export const PASSWORD_MIN_LENGTH = 8;

// Coil Constants
export const VALID_WIDTHS = [90, 110];
export const VALID_BG = [28, 30];
export const STANDARD_COIL_LENGTH = 4000;

// Production Constants
export const PRODUCTION_COLOR = 'Aluzinc';
export const PRODUCTION_WIDTH = 90;
export const PRODUCTION_TYPE = 'Risse';
export const PRODUCTION_BG = 30;
export const DEFAULT_SHEET_LENGTH = 3;

// Status Options
export const COIL_STATUS = {
  AVAILABLE: 'AVAILABLE',
  IN_USE: 'IN_USE',
  DEPLETED: 'DEPLETED'
};

export const SHEET_STATUS = {
  AVAILABLE: 'AVAILABLE',
  SOLD: 'SOLD',
  DAMAGED: 'DAMAGED'
};

// Status Display Colors
export const STATUS_COLORS = {
  AVAILABLE: 'bg-green-100 text-green-800',
  IN_USE: 'bg-yellow-100 text-yellow-800',
  DEPLETED: 'bg-red-100 text-red-800',
  SOLD: 'bg-blue-100 text-blue-800',
  DAMAGED: 'bg-orange-100 text-orange-800'
};