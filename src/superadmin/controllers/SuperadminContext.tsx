import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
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
import { superadminApi } from '../services/superadminApi';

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

function usePersistedSetter<T>(
  key: string,
  rawSetter: React.Dispatch<React.SetStateAction<T>>
): React.Dispatch<React.SetStateAction<T>> {
  return useCallback(
    (action: React.SetStateAction<T>) => {
      rawSetter((prev) => {
        const next = typeof action === 'function' ? (action as (p: T) => T)(prev) : action;
        superadminApi.saveCollection(key, next).catch(() => {});
        return next;
      });
    },
    [key, rawSetter]
  );
}

export const SuperadminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [institutions, rawSetInstitutions] = useState<InstitutionRecord[]>(initialInstitutionRecords);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);

  const [users, rawSetUsers] = useState<ManagedUserRecord[]>(initialManagedUsers);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const [programs, rawSetPrograms] = useState<CatalogueProgram[]>(initialCataloguePrograms);
  const [contentRecords, rawSetContentRecords] = useState<ContentRecord[]>(initialContentRecords);
  const [assessmentRecords, rawSetAssessmentRecords] =
    useState<AssessmentRecord[]>(initialAssessmentRecords);

  const [tickets, rawSetTickets] = useState<SupportTicketRecord[]>(initialSupportTickets);

  const [generalSettings, rawSetGeneralSettings] =
    useState<GeneralSettingsForm>(initialGeneralSettings);
  const [featureSettings, rawSetFeatureSettings] =
    useState<FeatureSettingItem[]>(initialFeatureSettings);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Hydrate persisted collections from MySQL without triggering write-backs
  useEffect(() => {
    let active = true;
    superadminApi
      .getState()
      .then((res) => {
        if (!active || !res.success || !res.data) return;
        const data = res.data;
        if (Array.isArray(data.institutions)) rawSetInstitutions(data.institutions);
        if (Array.isArray(data.users)) rawSetUsers(data.users);
        if (Array.isArray(data.programs)) rawSetPrograms(data.programs);
        if (Array.isArray(data.contentRecords)) rawSetContentRecords(data.contentRecords);
        if (Array.isArray(data.assessmentRecords)) rawSetAssessmentRecords(data.assessmentRecords);
        if (Array.isArray(data.tickets)) rawSetTickets(data.tickets);
        if (data.generalSettings && typeof data.generalSettings === 'object') {
          rawSetGeneralSettings(data.generalSettings);
        }
        if (Array.isArray(data.featureSettings)) rawSetFeatureSettings(data.featureSettings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const setInstitutions = usePersistedSetter('institutions', rawSetInstitutions);
  const setUsers = usePersistedSetter('users', rawSetUsers);
  const setPrograms = usePersistedSetter('programs', rawSetPrograms);
  const setContentRecords = usePersistedSetter('contentRecords', rawSetContentRecords);
  const setAssessmentRecords = usePersistedSetter('assessmentRecords', rawSetAssessmentRecords);
  const setTickets = usePersistedSetter('tickets', rawSetTickets);
  const setGeneralSettings = usePersistedSetter('generalSettings', rawSetGeneralSettings);
  const setFeatureSettings = usePersistedSetter('featureSettings', rawSetFeatureSettings);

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
