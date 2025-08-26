import React, { useState, useEffect } from 'react';
import { Link, CreateLinkData, UpdateLinkData } from '../types/Link';
import { linkService } from '../services/api';
import AddLinkForm from './AddLinkForm';
import EditLinkForm from './EditLinkForm';
import './AdminPanel.css';

interface AdminPanelProps {
  links: Link[];
  onLinksChange: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ links, onLinksChange }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingLink, setEditingLink] = useState<Link | null>(null);
  const [loading, setLoading] = useState<string>('');
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const checkConnection = () => {
      setIsConnected(linkService.isConnected());
    };

    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const handleAddLink = async (linkData: CreateLinkData) => {
    await linkService.createLink(linkData);
    setIsConnected(linkService.isConnected());
    onLinksChange();
  };

  const handleUpdateLink = async (id: string, linkData: UpdateLinkData) => {
    await linkService.updateLink(id, linkData);
    setIsConnected(linkService.isConnected());
    onLinksChange();
  };

  const handleDeleteLink = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this link?')) {
      return;
    }

    setLoading(id);
    try {
      await linkService.deleteLink(id);
      setIsConnected(linkService.isConnected());
      onLinksChange();
    } catch (error) {
      console.error('Error deleting link:', error);
    } finally {
      setLoading('');
    }
  };

  const handleToggleActive = async (link: Link) => {
    setLoading(link._id);
    try {
      await linkService.updateLink(link._id, {
        title: link.title,
        url: link.url,
        description: link.description,
        isActive: !link.isActive
      });
      setIsConnected(linkService.isConnected());
      onLinksChange();
    } catch (error) {
      console.error('Error toggling link status:', error);
    } finally {
      setLoading('');
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <div className="admin-title-section">
          <h2>Admin Panel</h2>
          <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
            <span className="status-indicator"></span>
            {isConnected ? 'Backend Connected' : 'Backend Disconnected - Using Local Storage'}
          </div>
        </div>
        <button 
          className="btn-primary"
          onClick={() => setShowAddForm(true)}
        >
          Add New Link
        </button>
      </div>

      <div className="admin-stats">
        <div className="stat-card">
          <h4>Total Links</h4>
          <span>{links.length}</span>
        </div>
        <div className="stat-card">
          <h4>Active Links</h4>
          <span>{links.filter(link => link.isActive).length}</span>
        </div>
        <div className="stat-card">
          <h4>Total Clicks</h4>
          <span>{links.reduce((sum, link) => sum + link.clickCount, 0)}</span>
        </div>
      </div>

      <div className="admin-links">
        {links.length === 0 ? (
          <p className="no-links">No links found. Add your first link!</p>
        ) : (
          <div className="links-table">
            <div className="table-header">
              <span>Title</span>
              <span>URL</span>
              <span>Clicks</span>
              <span>Status</span>
              <span>Actions</span>
            </div>
            {links.map((link) => (
              <div key={link._id} className="table-row">
                <span className="link-title">{link.title}</span>
                <span className="link-url">{link.url}</span>
                <span className="link-clicks">{link.clickCount}</span>
                <span className={`link-status ${link.isActive ? 'active' : 'inactive'}`}>
                  {link.isActive ? 'Active' : 'Inactive'}
                </span>
                <div className="link-actions">
                  <button
                    className="btn-edit"
                    onClick={() => setEditingLink(link)}
                    disabled={loading === link._id}
                  >
                    Edit
                  </button>
                  <button
                    className={`btn-toggle ${link.isActive ? 'deactivate' : 'activate'}`}
                    onClick={() => handleToggleActive(link)}
                    disabled={loading === link._id}
                  >
                    {loading === link._id ? '...' : (link.isActive ? 'Deactivate' : 'Activate')}
                  </button>
                  <button
                    className="btn-delete"
                    onClick={() => handleDeleteLink(link._id)}
                    disabled={loading === link._id}
                  >
                    {loading === link._id ? '...' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddForm && (
        <AddLinkForm
          onAddLink={handleAddLink}
          onCancel={() => setShowAddForm(false)}
        />
      )}

      {editingLink && (
        <EditLinkForm
          link={editingLink}
          onUpdateLink={handleUpdateLink}
          onCancel={() => setEditingLink(null)}
        />
      )}
    </div>
  );
};

export default AdminPanel;