import React, { useState } from 'react';
import { Link, UpdateLinkData } from '../types/Link';
import './AddLinkForm.css';

interface EditLinkFormProps {
  link: Link;
  onUpdateLink: (id: string, linkData: UpdateLinkData) => Promise<void>;
  onCancel: () => void;
}

const EditLinkForm: React.FC<EditLinkFormProps> = ({ link, onUpdateLink, onCancel }) => {
  const [formData, setFormData] = useState<UpdateLinkData>({
    title: link.title,
    url: link.url,
    description: link.description || '',
    isActive: link.isActive
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.url) {
      setError('Title and URL are required');
      return;
    }

    // Basic URL validation
    try {
      new URL(formData.url);
    } catch {
      setError('Please enter a valid URL');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await onUpdateLink(link._id, formData);
      onCancel();
    } catch (err) {
      setError('Failed to update link');
      console.error('Error updating link:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ 
      ...prev, 
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value 
    }));
  };

  return (
    <div className="add-link-form-overlay">
      <form className="add-link-form" onSubmit={handleSubmit}>
        <h3>Edit Link</h3>
        
        {error && <div className="error">{error}</div>}
        
        <div className="form-group">
          <label htmlFor="title">Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleInputChange}
            placeholder="Enter link title"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="url">URL *</label>
          <input
            type="url"
            id="url"
            name="url"
            value={formData.url}
            onChange={handleInputChange}
            placeholder="https://example.com"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Optional description"
            rows={3}
          />
        </div>

        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              name="isActive"
              checked={formData.isActive}
              onChange={handleInputChange}
            />
            Active
          </label>
        </div>

        <div className="form-actions">
          <button 
            type="button" 
            onClick={onCancel}
            className="btn-secondary"
            disabled={loading}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn-primary"
            disabled={loading}
          >
            {loading ? 'Updating...' : 'Update Link'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditLinkForm;