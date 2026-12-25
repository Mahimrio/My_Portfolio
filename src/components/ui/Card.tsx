import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const Card: React.FC<CardProps> = ({ children, className = '', style }) => {
  return (
    <div className={`ui-card ${className}`} style={style} data-glow>
      <div style={{ display: 'contents' }}>{children}</div>
    </div>
  );
};

export default Card;
