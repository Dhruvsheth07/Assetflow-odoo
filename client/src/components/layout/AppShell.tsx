import React, { useState } from 'react';
import Sidebar, { SIDEBAR_COLLAPSED_W, SIDEBAR_EXPANDED_W } from './Sidebar';
import { Outlet } from 'react-router-dom';

const AppShell: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);

  // The main content offset equals the collapsed icon-rail width + the 12px gap
  // When expanded, it uses the full sidebar width + gap
  const sideOffset = (collapsed ? SIDEBAR_COLLAPSED_W : SIDEBAR_EXPANDED_W) + 12 + 12;

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />

      {/* Main area — offset by sidebar width + its 12px left margin + 12px gap */}
      <div
        className="main-content"
        style={{
          marginLeft: sideOffset,
          transition: 'margin-left 0.25s cubic-bezier(0.4,0,0.2,1)',
          minWidth: 0,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AppShell;
