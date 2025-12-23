
export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface DocumentState {
  name: string;
  type: string;
  content: string; // Base64 for images, text for others
  mimeType: string;
}

export enum SimplificationLevel {
  KID = '5th Grader',
  TEEN = 'High Schooler',
  PROFESSIONAL = 'Clear Professional',
  EXPERT = 'Technical Summary'
}

export interface ExplanationResponse {
  summary: string;
  keyPoints: string[];
  jargonDefinitions: { term: string; definition: string }[];
}
