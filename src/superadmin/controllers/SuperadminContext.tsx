import React, { createContext, useContext, useState } from 'react';
import {
  AssessmentRecord,
  CatalogueProgram,
  ContentRecord,
  FeatureSettingItem,
  GeneralSettingsForm,
  initialAssessmentRecords,
  initialCataloguePrograms,
  initialContentRecords,
  initialFeatureSettings,
  initialGeneralSettings,
  initialInstitutionRecords,
  initialManagedUsers,
  initialSupportTickets,
  InstitutionRecord,
  ManagedUserRecord,
  SupportTicketRecord,
} from '../models/superadminModel';

interface SuperadminContextValue {
  institutions: InstitutionRecord[];
  setInstitutions: React.Dispatch<React.SetStateAction<InstitutionRecord[]>>;
  selectedInstitutionId: string | null;
  setSelectedInstitutionId: React.Dispatch<React.SetStateAction<string | null>>;

  users: ManagedUserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<ManagedUserRecord[]>>;
  selectedUserId: string | null;
  setSelectedUserId: React.Dispatch<React.SetStateAction<string | null>>;

  programs: CatalogueProgram[];
  setPrograms: React.Dispatch<React.SetStateAction<CatalogueProgram[]>>;

  contentRecords: ContentRecord[];
  setContentRecords: React.Dispatch<React.SetStateAction<ContentRecord[]>>;

  assessmentRecords: AssessmentRecord[];
  setAssessmentRecords: React.Dispatch<React.SetStateAction<AssessmentRecord[]>>;

  tickets: SupportTicketRecord[];
  setTickets: React.Dispatch<React.SetStateAction<SupportTicketRecord[]>>;

  generalSettings: GeneralSettingsForm;
  setGeneralSettings: React.Dispatch<React.SetStateAction<GeneralSettingsForm>>;
  featureSettings: FeatureSettingItem[];
  setFeatureSettings: React.Dispatch<React.SetStateAction<FeatureSettingItem[]>>;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

const SuperadminContext = createContext<SuperadminContextValue | null>(null);

export const SuperadminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [institutions, setInstitutions] = useState<InstitutionRecord[]>(initialInstitutionRecords);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);

  const [users, setUsers] = useState<ManagedUserRecord[]>(initialManagedUsers);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const [programs, setPrograms] = useState<CatalogueProgram[]>(initialCataloguePrograms);
  const [contentRecords, setContentRecords] = useState<ContentRecord[]>(initialContentRecords);
  const [assessmentRecords, setAssessmentRecords] =
    useState<AssessmentRecord[]>(initialAssessmentRecords);

  const [tickets, setTickets] = useState<SupportTicketRecord[]>(initialSupportTickets);

  const [generalSettings, setGeneralSettings] =
    useState<GeneralSettingsForm>(initialGeneralSettings);
  const [featureSettings, setFeatureSettings] =
    useState<FeatureSettingItem[]>(initialFeatureSettings);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  return (
    <SuperadminContext.Provider
      value={{
        institutions,
        setInstitutions,
        selectedInstitutionId,
        setSelectedInstitutionId,
        users,
        setUsers,
        selectedUserId,
        setSelectedUserId,
        programs,
        setPrograms,
        contentRecords,
        setContentRecords,
        assessmentRecords,
        setAssessmentRecords,
        tickets,
        setTickets,
        generalSettings,
        setGeneralSettings,
        featureSettings,
        setFeatureSettings,
        commandPaletteOpen,
        setCommandPaletteOpen,
      }}
    >
      {children}
    </SuperadminContext.Provider>
  );
};

export function useSuperadminStore(): SuperadminContextValue {
  const ctx = useContext(SuperadminContext);
  if (!ctx) {
    throw new Error('useSuperadminStore must be used inside <SuperadminProvider>');
  }
  return ctx;
}

