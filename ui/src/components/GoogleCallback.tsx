import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { setAccessToken } from '../services/auth';

const GoogleCallback: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshAuth } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    handleCallback();
  }, []);

  const handleCallback = async () => {
    try {
      // Get token from URL params
      const token = searchParams.get('token');
      const error = searchParams.get('error');

      if (error) {
        setError('Authentication failed. Please try again.');
        setTimeout(() => navigate('/login'), 3000);
        return;
      }

      if (!token) {
        setError('No authentication token received');
        setTimeout(() => navigate('/login'), 3000);
        return;
      }

      // Set the access token
      setAccessToken(token);

      // Refresh auth context to get user data
      await refreshAuth();

      // Redirect to dashboard
      navigate('/dashboard');
    } catch (err) {
      console.error('Google callback error:', err);
      setError('Failed to complete authentication');
      setTimeout(() => navigate('/login'), 3000);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <div style={{
        background: 'white',
        padding: '40px',
        borderRadius: '12px',
        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
        textAlign: 'center',
      }}>
        {error ? (
          <>
            <div style={{ marginBottom: '20px' }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="15" y1="9" x2="9" y2="15"/>
                <line x1="9" y1="9" x2="15" y2="15"/>
              </svg>
            </div>
            <h2 style={{ color: '#dc2626', marginBottom: '8px' }}>Authentication Failed</h2>
            <p style={{ color: '#718096' }}>{error}</p>
            <p style={{ color: '#a0aec0', fontSize: '14px', marginTop: '16px' }}>
              Redirecting to login...
            </p>
          </>
        ) : (
          <>
            <div className="spinner" style={{ 
              width: '40px',
              height: '40px',
              border: '4px solid #e2e8f0',
              borderTop: '4px solid #667eea',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 20px',
            }}></div>
            <h2 style={{ color: '#1a202c', marginBottom: '8px' }}>Completing Sign In</h2>
            <p style={{ color: '#718096' }}>Please wait while we authenticate you...</p>
          </>
        )}
      </div>
    </div>
  );
};

export default GoogleCallback;