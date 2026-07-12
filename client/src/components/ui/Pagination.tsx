import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ page, pages, onPageChange }) => {
  if (pages <= 1) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 0' }}>
      <button
        className="btn btn-secondary btn-sm btn-icon"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft size={14} />
      </button>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        Page {page} of {pages}
      </span>
      <button
        className="btn btn-secondary btn-sm btn-icon"
        disabled={page >= pages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
};

export default Pagination;
