import { Link, CreateLinkData, UpdateLinkData } from '../types/Link';

const STORAGE_KEY = 'dotly_links';

export const localStorageService = {
  // Get all links from localStorage
  getAllLinks: (): Link[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return [];
    }
  },

  // Save links to localStorage
  saveLinks: (links: Link[]): void => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  },

  // Get single link
  getLink: (id: string): Link | null => {
    const links = localStorageService.getAllLinks();
    return links.find(link => link._id === id) || null;
  },

  // Create new link
  createLink: (linkData: CreateLinkData): Link => {
    const links = localStorageService.getAllLinks();
    const newLink: Link = {
      _id: Date.now().toString(),
      ...linkData,
      clickCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    links.push(newLink);
    localStorageService.saveLinks(links);
    return newLink;
  },

  // Update link
  updateLink: (id: string, linkData: UpdateLinkData): Link | null => {
    const links = localStorageService.getAllLinks();
    const linkIndex = links.findIndex(link => link._id === id);
    
    if (linkIndex === -1) return null;
    
    const updatedLink = {
      ...links[linkIndex],
      ...linkData,
      updatedAt: new Date().toISOString()
    };
    
    links[linkIndex] = updatedLink;
    localStorageService.saveLinks(links);
    return updatedLink;
  },

  // Delete link
  deleteLink: (id: string): boolean => {
    const links = localStorageService.getAllLinks();
    const filteredLinks = links.filter(link => link._id !== id);
    
    if (filteredLinks.length === links.length) return false;
    
    localStorageService.saveLinks(filteredLinks);
    return true;
  },

  // Increment click count
  clickLink: (id: string): Link | null => {
    const links = localStorageService.getAllLinks();
    const linkIndex = links.findIndex(link => link._id === id);
    
    if (linkIndex === -1) return null;
    
    const updatedLink = {
      ...links[linkIndex],
      clickCount: links[linkIndex].clickCount + 1,
      updatedAt: new Date().toISOString()
    };
    
    links[linkIndex] = updatedLink;
    localStorageService.saveLinks(links);
    return updatedLink;
  },

  // Clear all data
  clearAll: (): void => {
    localStorage.removeItem(STORAGE_KEY);
  }
};