export interface Tutor {
  id: string; name: string; location: string; zone: string; role: string;
  industries?: string[]; specialties?: string[]; interests: string[];
  summary: string; bio: string; lessons: string[]; experience?: string;
  hours: number[]; days: number[];
}
