import React from 'react';
import { Link } from '../types/Link';
import './LinkCard.css';

interface LinkCardProps {
  link: Link;
  onClick: (linkId: string, url: string) => void;
}

const LinkCard: React.FC<LinkCardProps> = ({ link, onClick }) => {
  const handleClick = () => {
    onClick(link._id, link.url);
  };

  return (
    <div className="link-card" onClick={handleClick}>
      <div className="link-content">
        <h3 className="link-title">{link.title}</h3>
        {link.description && (
          <p className="link-description">{link.description}</p>
        )}
        <div className="link-meta">
          <span className="link-url">{link.url}</span>
          <span className="click-count">{link.clickCount} clicks</span>
        </div>
      </div>
    </div>
  );
};

export default LinkCard;