import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { authService } from '../services/auth';
import './Profile.css';

const Profile: React.FC = () => {
  const { user, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'profile' | 'password'>('profile');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    photoURL: user?.photoURL || '',
  });

  // Password form state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateProfileForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!profileData.name) {
      errors.name = 'Name is required';
    }
    if (profileData.photoURL && !isValidUrl(profileData.photoURL)) {
      errors.photoURL = 'Please enter a valid URL';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePasswordForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    if (!passwordData.currentPassword) {
      errors.currentPassword = 'Current password is required';
    }
    
    if (!passwordData.newPassword) {
      errors.newPassword = 'New password is required';
    } else if (passwordData.newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters';
    } else if (!/(?=.*[a-z])/.test(passwordData.newPassword)) {
      errors.newPassword = 'Password must contain a lowercase letter';
    } else if (!/(?=.*[A-Z])/.test(passwordData.newPassword)) {
      errors.newPassword = 'Password must contain an uppercase letter';
    } else if (!/(?=.*\d)/.test(passwordData.newPassword)) {
      errors.newPassword = 'Password must contain a number';
    } else if (!/(?=.*[^A-Za-z0-9])/.test(passwordData.newPassword)) {
      errors.newPassword = 'Password must contain a special character';
    }
    
    if (!passwordData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfileForm()) return;

    setLoading(true);
    setMessage(null);

    try {
      await authService.updateProfile({
        name: profileData.name,
        photoURL: profileData.photoURL || undefined,
      });
      await refreshAuth();
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to update profile';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    setLoading(true);
    setMessage(null);

    try {
      await authService.changePassword(
        passwordData.currentPassword,
        passwordData.newPassword
      );
      setMessage({ type: 'success', text: 'Password changed successfully!' });
      // Clear password fields
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err: any) {
      const errorMessage = err.response?.data?.error?.message || 'Failed to change password';
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  const isGoogleOnlyUser = user?.provider === 'google' && !user?.passwordHash;

  return (
    <div className="profile-container">
      <div className="profile-card">
        <div className="profile-header">
          <button 
            onClick={() => navigate('/dashboard')}
            className="back-button"
          >
            ← Back to Dashboard
          </button>
          <h2>Account Settings</h2>
        </div>

        <div className="profile-tabs">
          <button
            className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            Profile
          </button>
          <button
            className={`tab ${activeTab === 'password' ? 'active' : ''}`}
            onClick={() => setActiveTab('password')}
            disabled={isGoogleOnlyUser}
          >
            Password
            {isGoogleOnlyUser && <span className="tab-badge">Google Only</span>}
          </button>
        </div>

        {message && (
          <div className={`message ${message.type}`}>
            {message.text}
          </div>
        )}

        {activeTab === 'profile' && (
          <form onSubmit={handleProfileSubmit} className="profile-form">
            <div className="form-section">
              <h3>Profile Information</h3>
              
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  value={user?.email || ''}
                  disabled
                  className="disabled"
                />
                <span className="helper-text">Email cannot be changed</span>
              </div>

              <div className="form-group">
                <label htmlFor="name">Name</label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={profileData.name}
                  onChange={handleProfileChange}
                  placeholder="Enter your name"
                  className={validationErrors.name ? 'error' : ''}
                  disabled={loading}
                />
                {validationErrors.name && (
                  <span className="field-error">{validationErrors.name}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="photoURL">Photo URL</label>
                <input
                  type="text"
                  id="photoURL"
                  name="photoURL"
                  value={profileData.photoURL}
                  onChange={handleProfileChange}
                  placeholder="https://example.com/photo.jpg"
                  className={validationErrors.photoURL ? 'error' : ''}
                  disabled={loading}
                />
                {validationErrors.photoURL && (
                  <span className="field-error">{validationErrors.photoURL}</span>
                )}
                {profileData.photoURL && !validationErrors.photoURL && (
                  <img 
                    src={profileData.photoURL} 
                    alt="Profile preview" 
                    className="photo-preview"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}
              </div>

              <div className="form-info">
                <p><strong>Account Type:</strong> {user?.provider === 'google' ? 'Google' : 'Email'}</p>
                <p><strong>Role:</strong> {user?.role}</p>
                <p><strong>Email Verified:</strong> {user?.isEmailVerified ? 'Yes ✓' : 'No ✗'}</p>
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update Profile'}
            </button>
          </form>
        )}

        {activeTab === 'password' && !isGoogleOnlyUser && (
          <form onSubmit={handlePasswordSubmit} className="profile-form">
            <div className="form-section">
              <h3>Change Password</h3>
              
              <div className="form-group">
                <label htmlFor="currentPassword">Current Password</label>
                <input
                  type="password"
                  id="currentPassword"
                  name="currentPassword"
                  value={passwordData.currentPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter current password"
                  className={validationErrors.currentPassword ? 'error' : ''}
                  disabled={loading}
                />
                {validationErrors.currentPassword && (
                  <span className="field-error">{validationErrors.currentPassword}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="newPassword">New Password</label>
                <input
                  type="password"
                  id="newPassword"
                  name="newPassword"
                  value={passwordData.newPassword}
                  onChange={handlePasswordChange}
                  placeholder="Enter new password"
                  className={validationErrors.newPassword ? 'error' : ''}
                  disabled={loading}
                />
                {validationErrors.newPassword && (
                  <span className="field-error">{validationErrors.newPassword}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm New Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={passwordData.confirmPassword}
                  onChange={handlePasswordChange}
                  placeholder="Confirm new password"
                  className={validationErrors.confirmPassword ? 'error' : ''}
                  disabled={loading}
                />
                {validationErrors.confirmPassword && (
                  <span className="field-error">{validationErrors.confirmPassword}</span>
                )}
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={loading}
            >
              {loading ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Profile;