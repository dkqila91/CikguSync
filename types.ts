export type MainTrainingCategory = 'Kursus/Latihan' | 'Sesi Pembelajaran' | 'Pembelajaran Kendiri';

export interface TrainingRecord {
  id?: string;
  userId: string;
  mainCategory: MainTrainingCategory;
  subCategory?: string;
  title: string;
  organizer?: string;
  venue?: string;
  startDate: string;
  endDate?: string;
  durationHours?: number;
  durationMinutes?: number;
  epsaCategory?: string;
  createdAt: any;
}

export type AchievementCategory = 'Anugerah' | 'Pertandingan' | 'Persijilan' | 'Pengiktirafan';
export type AchievementLevel = 'Antarabangsa' | 'Kebangsaan' | 'Negeri' | 'Bahagian' | 'Daerah';

export interface AchievementRecord {
  id?: string;
  userId: string;
  category: AchievementCategory;
  level?: AchievementLevel;
  title: string;
  date: string;
  type?: string;
  achievement?: string;
  certificateUrl?: string;
  createdAt: any;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}
