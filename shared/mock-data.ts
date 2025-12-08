import type { User, Chat, ChatMessage, Patient, Appointment, Staff, InventoryItem, Invoice } from './types';
import { subDays, addHours } from 'date-fns';
const now = new Date();
// --- Hospia Mock Data ---
export const MOCK_STAFF: Staff[] = [
  { id: 'staff-1', name: 'Dr. Evelyn Reed', role: 'Doctor', department: 'Cardiology', onDuty: true },
  { id: 'staff-2', name: 'Dr. Marcus Thorne', role: 'Doctor', department: 'Neurology', onDuty: true },
  { id: 'staff-3', name: 'Nurse Alice Johnson', role: 'Nurse', department: 'General', onDuty: true },
  { id: 'staff-4', name: 'Admin Bob Williams', role: 'Admin', department: 'Administration', onDuty: false },
];
export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'pat-1',
    name: 'Liam Gallagher',
    dob: '1990-05-15',
    gender: 'Male',
    contact: { phone: '555-0101', email: 'liam.g@example.com' },
    address: '123 Oasis St, Manchester',
    createdAt: subDays(now, 10).getTime(),
  },
  {
    id: 'pat-2',
    name: 'Olivia Chen',
    dob: '1985-11-22',
    gender: 'Female',
    contact: { phone: '555-0102', email: 'olivia.c@example.com' },
    address: '456 Maple Ave, Toronto',
    createdAt: subDays(now, 25).getTime(),
  },
  {
    id: 'pat-3',
    name: 'Benjamin Carter',
    dob: '2001-02-10',
    gender: 'Male',
    contact: { phone: '555-0103', email: 'ben.c@example.com' },
    address: '789 Pine Ln, Austin',
    createdAt: subDays(now, 5).getTime(),
  },
  {
    id: 'pat-4',
    name: 'Sophia Rodriguez',
    dob: '1998-07-30',
    gender: 'Female',
    contact: { phone: '555-0104', email: 'sophia.r@example.com' },
    address: '101 Elm Rd, Miami',
    createdAt: subDays(now, 40).getTime(),
  },
];
export const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: 'appt-1',
    patientId: 'pat-1',
    staffId: 'staff-1',
    ts: addHours(now, 2).getTime(),
    duration: 30,
    notes: 'Routine check-up.',
    status: 'Scheduled',
    createdAt: subDays(now, 1).getTime(),
  },
  {
    id: 'appt-2',
    patientId: 'pat-2',
    staffId: 'staff-2',
    ts: addHours(now, 4).getTime(),
    duration: 60,
    notes: 'Follow-up consultation.',
    status: 'Scheduled',
    createdAt: subDays(now, 2).getTime(),
  },
  {
    id: 'appt-3',
    patientId: 'pat-3',
    staffId: 'staff-1',
    ts: addHours(now, 6).getTime(),
    duration: 30,
    notes: 'Pre-op assessment.',
    status: 'Scheduled',
    createdAt: subDays(now, 3).getTime(),
  },
  {
    id: 'appt-4',
    patientId: 'pat-4',
    staffId: 'staff-3',
    ts: subDays(now, 1).getTime(),
    duration: 45,
    notes: 'Annual physical.',
    status: 'Completed',
    createdAt: subDays(now, 4).getTime(),
  },
];
export const MOCK_INVENTORY: InventoryItem[] = [
  { id: 'inv-1', name: 'Saline Solution (500ml)', quantity: 50, lowStockThreshold: 20 },
  { id: 'inv-2', name: 'Gauze Pads (Box of 100)', quantity: 15, lowStockThreshold: 25 },
];
export const MOCK_INVOICES: Invoice[] = [
  { id: 'invc-1', patientId: 'pat-4', amount: 250.00, status: 'Paid', dueDate: subDays(now, 15).toISOString().split('T')[0], createdAt: subDays(now, 20).getTime() },
  { id: 'invc-2', patientId: 'pat-2', amount: 75.50, status: 'Unpaid', dueDate: addHours(now, 72).toISOString().split('T')[0], createdAt: subDays(now, 5).getTime() },
];
// --- Template Demo Data (keep for compatibility) ---
export const MOCK_USERS: User[] = [
  { id: 'u1', name: 'User A' },
  { id: 'u2', name: 'User B' }
];
export const MOCK_CHATS: Chat[] = [
  { id: 'c1', title: 'General' },
];
export const MOCK_CHAT_MESSAGES: ChatMessage[] = [
  { id: 'm1', chatId: 'c1', userId: 'u1', text: 'Hello', ts: Date.now() },
];