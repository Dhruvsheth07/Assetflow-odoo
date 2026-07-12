import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const cls = `badge badge-${status.toLowerCase().replace(/\s+/g, '')}`;
  return <span className={cls}>{status}</span>;
};

export default StatusBadge;
