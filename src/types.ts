export type ResponseType = 'SIM' | 'NÃO' | 'NA';

export interface ChecklistItem {
  id: number;
  text: string;
}

export interface ChecklistSection {
  id: string;
  title: string;
  items: ChecklistItem[];
}

export type FarolStatus = 'VERDE' | 'AMARELO' | 'VERMELHO';

export interface ReportHeader {
  driverName: string;
  plate: string; // compatibility combined string
  plateCavalo?: string;
  plateReboque1?: string;
  plateReboque2?: string;
  date: string;
  farol: FarolStatus;
  docId: string;
  revision: string;
}

export interface Driver {
  id: string;
  name: string;
  plateCavalo: string;
  plateReboque1?: string;
  plateReboque2?: string;
}

export interface ImageEvidence {
  id: string;
  dataUrl: string; // Base64 encoded string
  caption: string;
}

export interface EmailContact {
  id: string;
  name: string;
  email: string;
}

export interface SettingsConfig {
  companyLogo: string | null; // Base64 URL
  emailContacts: EmailContact[];
  driveConnected: boolean;
  driveFolderId: string;
  driveFolderName: string;
}

export interface ReportState {
  header: ReportHeader;
  checklistResponses: Record<number, ResponseType>;
  images: ImageEvidence[];
  notes: string;
  currentStep: number; // 0: Header, 1: Checklist, 2: Uploads & Notes, 3: Completed
}
