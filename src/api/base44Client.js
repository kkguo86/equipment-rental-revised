import { createClient } from '@base44/sdk';
// import { getAccessToken } from '@base44/sdk/utils/auth-utils';

// Create a client with authentication required
export const base44 = createClient({
  appId: "689426475ec56a20dca5f35c", 
  requiresAuth: true // Ensure authentication is required for all operations
});
