import axios from 'axios';
import { Link, CreateLinkData, UpdateLinkData } from '../types/Link';
import { localStorageService } from './localStorage';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 5000,
});

let isBackendConnected = true;

const checkBackendConnection = async (): Promise<boolean> => {
  try {
    await api.get('/health', { timeout: 3000 });
    isBackendConnected = true;
    return true;
  } catch (error) {
    isBackendConnected = false;
    return false;
  }
};

export const linkService = {
  // Check backend status
  isConnected: () => isBackendConnected,

  // Get all links
  getAllLinks: async (): Promise<Link[]> => {
    try {
      const response = await api.get('/links');
      isBackendConnected = true;
      return response.data;
    } catch (error) {
      isBackendConnected = false;
      return localStorageService.getAllLinks();
    }
  },

  // Get single link
  getLink: async (id: string): Promise<Link> => {
    try {
      const response = await api.get(`/links/${id}`);
      isBackendConnected = true;
      return response.data;
    } catch (error) {
      isBackendConnected = false;
      const link = localStorageService.getLink(id);
      if (!link) throw new Error('Link not found');
      return link;
    }
  },

  // Create new link
  createLink: async (linkData: CreateLinkData): Promise<Link> => {
    try {
      const response = await api.post('/links', linkData);
      isBackendConnected = true;
      return response.data;
    } catch (error) {
      isBackendConnected = false;
      return localStorageService.createLink(linkData);
    }
  },

  // Update link
  updateLink: async (id: string, linkData: UpdateLinkData): Promise<Link> => {
    try {
      const response = await api.put(`/links/${id}`, linkData);
      isBackendConnected = true;
      return response.data;
    } catch (error) {
      isBackendConnected = false;
      const link = localStorageService.updateLink(id, linkData);
      if (!link) throw new Error('Link not found');
      return link;
    }
  },

  // Delete link
  deleteLink: async (id: string): Promise<void> => {
    try {
      await api.delete(`/links/${id}`);
      isBackendConnected = true;
    } catch (error) {
      isBackendConnected = false;
      const success = localStorageService.deleteLink(id);
      if (!success) throw new Error('Link not found');
    }
  },

  // Increment click count
  clickLink: async (id: string): Promise<Link> => {
    try {
      const response = await api.post(`/links/${id}/click`);
      isBackendConnected = true;
      return response.data;
    } catch (error) {
      isBackendConnected = false;
      const link = localStorageService.clickLink(id);
      if (!link) throw new Error('Link not found');
      return link;
    }
  },

  // Check connection status
  checkConnection: checkBackendConnection,
};

export default api;