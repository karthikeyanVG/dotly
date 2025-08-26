import React, { useState } from 'react';
import { CreateLinkData } from '../types/Link';
import './AddLinkForm.css';

interface AddLinkFormProps {
  onAddLink: (linkData: CreateLinkData) => Promise<void>;
  onCancel: () => void;
}

const AddLinkForm: React.FC<AddLinkFormProps> = ({ onAddLink, onCancel }) => {
  const [formData, setFormData] = useState<CreateLinkData>({
    title: '',
    url: '',
    description: ''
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
      await onAddLink(formData);
      setFormData({ title: '', url: '', description: '' });
      onCancel();
    } catch (err) {
      setError('Failed to add link');
      console.error('Error adding link:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  return (
    <div className="add-link-form-overlay">
      <form className="add-link-form" onSubmit={handleSubmit}>
        <h3>Add New Link</h3>
        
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
            {loading ? 'Adding...' : 'Add Link'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddLinkForm;