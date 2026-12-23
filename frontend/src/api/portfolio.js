/**
 * Portfolio API Endpoints
 *
 * Centralized functions for portfolio-related API calls
 */

import apiClient from './client';

/**
 * Fetch complete portfolio data (all sections)
 */
export const getPortfolio = () => apiClient.get('/portfolio');

/**
 * Create a new contact/message
 */
export const createContact = (data) => apiClient.post('/contacts', data);
