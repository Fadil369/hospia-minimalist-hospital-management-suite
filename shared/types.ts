export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}
// Hospia specific types
export interface Patient {
  id: string;
  name: string;
  dob: string; // ISO 8601 date string
  gender: 'Male' | 'Female' | 'Other';
  contact: {
    phone: string;
    email: string;
  };
  address: string;
  notes?: string; // Optional field for clinical notes
  createdAt: number; // epoch millis
}
export interface Appointment {
  id: string;
  patientId: string;
  staffId: string;
  ts: number; // epoch millis UTC
  duration: number; // in minutes
  notes: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  createdAt: number; // epoch millis
}
export interface Staff {
  id: string;
  name: string;
  role: 'Doctor' | 'Nurse' | 'Admin' | 'Specialist';
  department: string;
  onDuty: boolean;
}
export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  lowStockThreshold: number;
}
export interface Invoice {
  id: string;
  patientId: string;
  amount: number;
  status: 'Paid' | 'Unpaid' | 'Overdue';
  dueDate: string; // ISO 8601 date string
  createdAt: number; // epoch millis
}
// Minimal real-world chat example types (shared by frontend and worker)
export interface User {
  id: string;
  name: string;
}
export interface Chat {
  id: string;
  title: string;
}
export interface ChatMessage {
  id: string;
  chatId: string;
  userId: string;
  text: string;
  ts: number; // epoch millis
}