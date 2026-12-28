import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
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
import {
  CatalogCategoriesConfig,
  DEFAULT_CATALOG_CATEGORIES,
} from '../../config/catalogDefaults';

interface SuperadminContextValue {
  institutions: InstitutionRecord[];
  setInstitutions: React.Dispatch<React.SetStateAction<InstitutionRecord[]>>;
  syncInstitutionsFromServer: (
    updater: (prev: InstitutionRecord[]) => InstitutionRecord[],
    nextVersion?: number
  ) => void;
  selectedInstitutionId: string | null;
  setSelectedInstitutionId: React.Dispatch<React.SetStateAction<string | null>>;

  users: ManagedUserRecord[];
  setUsers: React.Dispatch<React.SetStateAction<ManagedUserRecord[]>>;
  syncUsersFromServer: (
    updater: (prev: ManagedUserRecord[]) => ManagedUserRecord[]
  ) => void;
  selectedUserId: string | null;
  setSelectedUserId: React.Dispatch<React.SetStateAction<string | null>>;
  focusedUserInstitutionId: number | null;
  setFocusedUserInstitutionId: React.Dispatch<React.SetStateAction<number | null>>;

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

  catalogCategories: CatalogCategoriesConfig;
  setCatalogCategories: React.Dispatch<React.SetStateAction<CatalogCategoriesConfig>>;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: React.Dispatch<React.SetStateAction<boolean>>;

  hydrateSuperadminState: () => void;
}

const SuperadminContext = createContext<SuperadminContextValue | null>(null);

function usePersistedSetter<T>(
  key: string,
  stateRef: React.MutableRefObject<T>,
  rawSetter: React.Dispatch<React.SetStateAction<T>>,
  versionsRef: React.MutableRefObject<Record<string, number>>
): React.Dispatch<React.SetStateAction<T>> {
  return useCallback(
    (action: React.SetStateAction<T>) => {
      const next =
        typeof action === 'function'
          ? (action as (p: T) => T)(stateRef.current)
          : action;
      stateRef.current = next;
      rawSetter(next);

      const expectedVersion = versionsRef.current[key];
      superadminApi
        .saveCollection(key, next, expectedVersion)
        .then((res) => {
          if (res?.data?.version !== undefined) {
            versionsRef.current[key] = Number(res.data.version);
          }
        })
        .catch((err: any) => {
          if (err?.status === 409) {
            // Version conflict: force re-hydrate authoritative state from MySQL
            superadminApi
              .getState()
              .then((res) => {
                if (res?.meta?.versions && typeof res.meta.versions === 'object') {
                  versionsRef.current = { ...res.meta.versions };
                }
              })
              .catch(() => {});
          } else {
            console.warn(`[Superadmin] Failed to persist ${key}:`, err?.message || err);
          }
        });
    },
    [key, stateRef, rawSetter, versionsRef]
  );
}

export const SuperadminProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [institutions, rawSetInstitutions] = useState<InstitutionRecord[]>(initialInstitutionRecords);
  const institutionsRef = useRef(institutions);
  const [selectedInstitutionId, setSelectedInstitutionId] = useState<string | null>(null);

  const [users, rawSetUsers] = useState<ManagedUserRecord[]>(initialManagedUsers);
  const usersRef = useRef(users);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [focusedUserInstitutionId, setFocusedUserInstitutionId] = useState<number | null>(null);

  const [programs, rawSetPrograms] = useState<CatalogueProgram[]>(initialCataloguePrograms);
  const programsRef = useRef(programs);

  const [contentRecords, rawSetContentRecords] = useState<ContentRecord[]>(initialContentRecords);
  const contentRef = useRef(contentRecords);

  const [assessmentRecords, rawSetAssessmentRecords] =
    useState<AssessmentRecord[]>(initialAssessmentRecords);
  const assessmentRef = useRef(assessmentRecords);

  const [tickets, rawSetTickets] = useState<SupportTicketRecord[]>(initialSupportTickets);
  const ticketsRef = useRef(tickets);

  const [generalSettings, rawSetGeneralSettings] =
    useState<GeneralSettingsForm>(initialGeneralSettings);
  const generalSettingsRef = useRef(generalSettings);

  const [featureSettings, rawSetFeatureSettings] =
    useState<FeatureSettingItem[]>(initialFeatureSettings);
  const featureSettingsRef = useRef(featureSettings);

  const [catalogCategories, rawSetCatalogCategories] =
    useState<CatalogCategoriesConfig>(DEFAULT_CATALOG_CATEGORIES);
  const catalogCategoriesRef = useRef(catalogCategories);

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const versionsRef = useRef<Record<string, number>>({});
  const hydratingRef = useRef(false);

  // Hydrate persisted Superadmin collections whenever invoked by the superadmin portal
  const hydrateSuperadminState = useCallback(() => {
    if (hydratingRef.current) return;
    hydratingRef.current = true;

    superadminApi
      .getState()
      .then((res) => {
        if (!res.success || !res.data) return;
        const data = res.data;
        if (res.meta?.versions && typeof res.meta.versions === 'object') {
          versionsRef.current = { ...res.meta.versions };
        }
        if (Array.isArray(data.institutions)) {
          institutionsRef.current = data.institutions;
          rawSetInstitutions(data.institutions);
        }
        if (Array.isArray(data.users) && data.users.length > 0) {
          const normalizedUsers: ManagedUserRecord[] = data.users.map((u: any, idx: number) => ({
            id: String(u?.id || `u-db-${idx + 1}`),
            code: String(u?.code || `USR-${String(idx + 1).padStart(3, '0')}`),
            name: String(u?.name || u?.email?.split?.('@')?.[0] || 'Platform User'),
            avatar: u?.avatar || u?.avatar_url || undefined,
            largeAvatar: u?.largeAvatar || u?.avatar || u?.avatar_url || undefined,
            email: String(u?.email || ''),
            phone: String(u?.phone || '').trim() || 'Not set',
            dob: String(u?.dob || '').trim() || 'Not set',
            gender: String(u?.gender || '').trim() || 'Not Specified',
            institutionId:
              u?.institutionId !== undefined && u?.institutionId !== null
                ? Number(u.institutionId)
                : undefined,
            institutionName: String(u?.institutionName || 'Unassigned institution'),
            institutionSubName: u?.institutionSubName ?? '',
            institutionTypeLabel: String(u?.institutionTypeLabel || 'Institution'),
            institutionLogo: String(
              u?.institutionLogo || '/image/superadmin/inst-ush.png'
            ),
            role: u?.role || 'Learner',
            roleTone: u?.roleTone || 'blue',
            programEnrollment: String(u?.programEnrollment || '').trim() || 'Not enrolled',
            batchInfo: String(u?.batchInfo || '').trim() || 'Not enrolled',
            status: u?.status === 'Inactive' ? 'Inactive' : 'Active',
            lastActiveDate: String(u?.lastActiveDate || 'Not yet'),
            lastActiveTime: String(u?.lastActiveTime || ''),
            accountCreated: String(u?.accountCreated || 'Unknown'),
            twoFactorEnabled: Boolean(u?.twoFactorEnabled),
          }));
          usersRef.current = normalizedUsers;
          rawSetUsers(normalizedUsers);
        }
        if (Array.isArray(data.programs) && data.programs.length > 0) {
          const fallbackProg = initialCataloguePrograms[0]!;
          const normalizedProgs: CatalogueProgram[] = data.programs.map((p: any) => ({
            ...fallbackProg,
            ...p,
            id: String(p?.id || fallbackProg.id),
            title: String(p?.title || 'Untitled Program'),
            description: String(p?.description || ''),
            thumbnail: String(p?.thumbnail || '/image/superadmin/prog-general-english.png'),
            type: String(p?.type || 'General English'),
            typeTone: p?.typeTone || 'blue',
            level: String(p?.level || 'Intermediate'),
            levelTone: p?.levelTone || 'blue',
            units: Number(p?.units || 12),
            enrolled: Number(p?.enrolled ?? p?.learners ?? 0),
            institutions: Number(p?.institutions || 1),
            status: p?.status || 'Active',
            price: Number(p?.price ?? 0),
            discountPrice:
              p?.discountPrice !== undefined && p?.discountPrice !== null
                ? Number(p.discountPrice)
                : null,
            discountPercent:
              p?.discountPercent !== undefined && p?.discountPercent !== null
                ? Number(p.discountPercent)
                : null,
            currency: String(p?.currency || 'IDR'),
            billingCycle: String(p?.billingCycle || 'Per Program'),
            lastUpdatedDate: String(p?.lastUpdatedDate || 'Live DB'),
            lastUpdatedTime: String(p?.lastUpdatedTime || 'Synced'),
          }));
          programsRef.current = normalizedProgs;
          rawSetPrograms(normalizedProgs);
        }
        if (Array.isArray(data.contentRecords) && data.contentRecords.length > 0) {
          const fallbackContent = initialContentRecords[0]!;
          const normalizedContent: ContentRecord[] = data.contentRecords.map((c: any) => ({
            ...fallbackContent,
            ...c,
            id: String(c?.id || fallbackContent.id),
            title: String(c?.title || 'Untitled Content'),
            description: String(c?.description || ''),
            type: c?.type || 'Interactive',
            typeTone: c?.typeTone || 'blue',
            tabGroup: c?.tabGroup || 'Learning Materials',
            program: String(c?.program || 'General English Program'),
            lastUpdatedDate: String(c?.lastUpdatedDate || c?.updatedDate || 'Live DB'),
            lastUpdatedAuthor: String(c?.lastUpdatedAuthor || 'DB Sync'),
            status: c?.status || 'Published',
            views: Number(c?.views ?? 0),
            level: String(c?.level || 'All Levels'),
            duration: String(c?.duration || '-'),
            fileSize: String(c?.fileSize || '-'),
          }));
          contentRef.current = normalizedContent;
          rawSetContentRecords(normalizedContent);
        }
        if (Array.isArray(data.assessmentRecords) && data.assessmentRecords.length > 0) {
          const fallbackAss = initialAssessmentRecords[0]!;
          const normalizedAss: AssessmentRecord[] = data.assessmentRecords.map((a: any) => ({
            ...fallbackAss,
            ...a,
            id: String(a?.id || fallbackAss.id),
            title: String(a?.title || 'Untitled Assessment'),
            description: String(a?.description || ''),
            type: a?.type || 'Quiz',
            typeTone: a?.typeTone || 'purple',
            skills: Array.isArray(a?.skills) ? a.skills : [{ label: 'Grammar', tone: 'blue' as const }],
            program: String(a?.program || 'General English Program'),
            itemsCount: a?.itemsCount ?? a?.questions ?? null,
            difficulty: a?.difficulty || null,
            difficultyTone: a?.difficultyTone || 'blue',
            status: a?.status || 'Published',
            lastUpdatedDate: String(a?.lastUpdatedDate || 'Live DB'),
            lastUpdatedAuthor: String(a?.lastUpdatedAuthor || 'DB Sync'),
          }));
          assessmentRef.current = normalizedAss;
          rawSetAssessmentRecords(normalizedAss);
        }
        if (Array.isArray(data.tickets)) {
          ticketsRef.current = data.tickets;
          rawSetTickets(data.tickets);
        }
        if (data.generalSettings && typeof data.generalSettings === 'object') {
          generalSettingsRef.current = data.generalSettings;
          rawSetGeneralSettings(data.generalSettings);
        }
        if (Array.isArray(data.featureSettings)) {
          featureSettingsRef.current = data.featureSettings;
          rawSetFeatureSettings(data.featureSettings);
        }
        if (data.catalogCategories && typeof data.catalogCategories === 'object') {
          const nextCat: CatalogCategoriesConfig = {
            assessmentCategories:
              Array.isArray(data.catalogCategories.assessmentCategories) &&
              data.catalogCategories.assessmentCategories.length > 0
                ? data.catalogCategories.assessmentCategories
                : DEFAULT_CATALOG_CATEGORIES.assessmentCategories,
            courseCategories:
              Array.isArray(data.catalogCategories.courseCategories) &&
              data.catalogCategories.courseCategories.length > 0
                ? data.catalogCategories.courseCategories
                : DEFAULT_CATALOG_CATEGORIES.courseCategories,
          };
          catalogCategoriesRef.current = nextCat;
          rawSetCatalogCategories(nextCat);
        }
      })
      .catch(() => {})
      .finally(() => {
        hydratingRef.current = false;
      });
  }, []);

  const setInstitutions = usePersistedSetter('institutions', institutionsRef, rawSetInstitutions, versionsRef);
  const syncInstitutionsFromServer = useCallback(
    (
      updater: (prev: InstitutionRecord[]) => InstitutionRecord[],
      nextVersion?: number
    ) => {
      const next = updater(institutionsRef.current);
      institutionsRef.current = next;
      rawSetInstitutions(next);
      if (typeof nextVersion === 'number' && Number.isFinite(nextVersion)) {
        versionsRef.current['institutions'] = nextVersion;
      }
    },
    []
  );
  const setUsers = usePersistedSetter('users', usersRef, rawSetUsers, versionsRef);
  const syncUsersFromServer = useCallback(
    (updater: (prev: ManagedUserRecord[]) => ManagedUserRecord[]) => {
      const next = updater(usersRef.current);
      usersRef.current = next;
      rawSetUsers(next);
    },
    []
  );
  const setPrograms = usePersistedSetter('programs', programsRef, rawSetPrograms, versionsRef);
  const setContentRecords = usePersistedSetter('contentRecords', contentRef, rawSetContentRecords, versionsRef);
  const setAssessmentRecords = usePersistedSetter('assessmentRecords', assessmentRef, rawSetAssessmentRecords, versionsRef);
  const setTickets = usePersistedSetter('tickets', ticketsRef, rawSetTickets, versionsRef);
  const setGeneralSettings = usePersistedSetter('generalSettings', generalSettingsRef, rawSetGeneralSettings, versionsRef);
  const setFeatureSettings = usePersistedSetter('featureSettings', featureSettingsRef, rawSetFeatureSettings, versionsRef);
  const setCatalogCategories = usePersistedSetter('catalogCategories', catalogCategoriesRef, rawSetCatalogCategories, versionsRef);

  return (
    <SuperadminContext.Provider
      value={{
        institutions,
        setInstitutions,
        syncInstitutionsFromServer,
        selectedInstitutionId,
        setSelectedInstitutionId,
        users,
        setUsers,
        syncUsersFromServer,
        selectedUserId,
        setSelectedUserId,
        focusedUserInstitutionId,
        setFocusedUserInstitutionId,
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
        catalogCategories,
        setCatalogCategories,
        commandPaletteOpen,
        setCommandPaletteOpen,
        hydrateSuperadminState,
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

export function useOptionalSuperadminStore(): SuperadminContextValue | null {
  return useContext(SuperadminContext);
}
