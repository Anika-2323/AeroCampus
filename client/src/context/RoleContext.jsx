import React, { createContext, useContext, useState } from 'react';

const RoleContext = createContext();

export const ROLES = [
  'Campus Administrator',
  'HOD',
  'Faculty / Staff',
  'Student',
  'Security Personnel',
  'Maintenance Staff',
  'Event Coordinator'
];

export const RoleProvider = ({ children }) => {
  const [currentRole, setCurrentRole] = useState('Campus Administrator');

  return (
    <RoleContext.Provider value={{ currentRole, setCurrentRole, roles: ROLES }}>
      {children}
    </RoleContext.Provider>
  );
};

export const useRole = () => useContext(RoleContext);