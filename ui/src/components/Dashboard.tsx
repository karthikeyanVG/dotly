import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Link } from '../types/Link';
import { linkService } from '../services/api';
import LinkCard from './LinkCard';
import AdminPanel from './AdminPanel';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdmin, setShowAdmin] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchLinks();
  }, []);

  const fetchLinks = async () => {
    try {
      setLoading(true);
      const fetchedLinks = await linkService.getAllLinks();
      setLinks(fetchedLinks);
      setError('');
    } catch (err) {
      setError('Failed to fetch links');
      console.error('Error fetching links:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLinkClick = async (linkId: string, url: string) => {
    try {
      await linkService.clickLink(linkId);
      window.open(url, '_blank');
      fetchLinks(); // Refresh to show updated click count
    } catch (err) {
      console.error('Error tracking click:', err);
      window.open(url, '_blank'); // Still open the link even if tracking fails
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  if (loading) {
    return (
      <div className="dashboard loading">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="user-info">
            {user?.photoURL && (
              <img 
                src={user.photoURL} 
                alt={user.name} 
                className="user-avatar"
              />
            )}
            <div>
              <h1>Welcome, {user?.name}!</h1>
              <p className="subtitle">Manage your links dashboard</p>
            </div>
          </div>
          <div className="header-actions">
            {!user?.isEmailVerified && (
              <div className="email-warning">
                ⚠️ Please verify your email
              </div>
            )}
            <button 
              className="btn-secondary"
              onClick={() => setShowAdmin(!showAdmin)}
            >
              {showAdmin ? 'View Links' : 'Admin Panel'}
            </button>
            <button 
              className="btn-secondary"
              onClick={() => navigate('/profile')}
            >
              Profile
            </button>
            <button 
              className="btn-primary"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        {error && <div className="error">{error}</div>}
        
        {showAdmin ? (
          <AdminPanel links={links} onLinksChange={fetchLinks} />
        ) : (
          <div className="links-container">
            {links.length === 0 ? (
              <div className="no-links">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#a0aec0" strokeWidth="2">
                  <path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                <h3>No links yet</h3>
                <p>Start by adding your first link in the admin panel</p>
                <button 
                  className="btn-primary"
                  onClick={() => setShowAdmin(true)}
                >
                  Add Your First Link
                </button>
              </div>
            ) : (
              links.map((link) => (
                <LinkCard
                  key={link._id}
                  link={link}
                  onClick={handleLinkClick}
                />
              ))
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;