import React, { useState } from 'react';
import { Building2, Tag, Users } from 'lucide-react';
import DepartmentTab from './DepartmentTab';
import CategoryTab from './CategoryTab';
import EmployeeDirectoryTab from './EmployeeDirectoryTab';

const tabs = [
  { id: 'departments', label: 'Departments', icon: <Building2 size={14} /> },
  { id: 'categories', label: 'Asset Categories', icon: <Tag size={14} /> },
  { id: 'employees', label: 'Employee Directory', icon: <Users size={14} /> },
];

const OrgSetup: React.FC = () => {
  const [activeTab, setActiveTab] = useState('departments');

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title">Organization Setup</h1>
          <p className="page-subtitle">Manage departments, asset categories, and employee roles</p>
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {/* Tabs */}
        <div className="tabs" style={{ margin: 0, padding: '0 20px' }}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab`}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                borderBottom: activeTab === tab.id ? '2px solid var(--accent)' : '2px solid transparent',
                color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-muted)',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>

        <div style={{ padding: 20 }}>
          {activeTab === 'departments' && <DepartmentTab />}
          {activeTab === 'categories' && <CategoryTab />}
          {activeTab === 'employees' && <EmployeeDirectoryTab />}
        </div>
      </div>
    </div>
  );
};

export default OrgSetup;
