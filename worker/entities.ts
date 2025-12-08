/**
 * Hospia Entities: Patient, Appointment, Staff, etc.
 */
import { IndexedEntity, type Env } from "./core-utils";
import type { User, Chat, ChatMessage, Patient, Appointment, Staff, InventoryItem, Invoice } from "@shared/types";
import { MOCK_CHAT_MESSAGES, MOCK_CHATS, MOCK_USERS, MOCK_PATIENTS, MOCK_APPOINTMENTS, MOCK_STAFF, MOCK_INVENTORY, MOCK_INVOICES } from "@shared/mock-data";
import { startOfDay, endOfDay } from 'date-fns';
// PATIENT ENTITY
export class PatientEntity extends IndexedEntity<Patient> {
  static readonly entityName = "patient";
  static readonly indexName = "patients";
  static readonly initialState: Patient = { id: "", name: "", dob: "", gender: "Other", contact: { phone: "", email: "" }, address: "", createdAt: 0 };
  static seedData = MOCK_PATIENTS;
}
// APPOINTMENT ENTITY
export class AppointmentEntity extends IndexedEntity<Appointment> {
  static readonly entityName = "appointment";
  static readonly indexName = "appointments";
  static readonly initialState: Appointment = { id: "", patientId: "", staffId: "", ts: 0, duration: 30, notes: "", status: "Scheduled", createdAt: 0 };
  static seedData = MOCK_APPOINTMENTS;
  static async createWithConflictCheck(env: Env, state: Omit<Appointment, 'id' | 'createdAt'>): Promise<{ appointment: Appointment | null, conflict: boolean, message: string }> {
    const allAppointments = (await this.list(env, null, 1000)).items; // Note: In production, this should be a more targeted query.
    const newApptStart = state.ts;
    const newApptEnd = state.ts + state.duration * 60 * 1000;
    const conflict = allAppointments.find(appt => {
      if (appt.staffId !== state.staffId || appt.status === 'Cancelled') return false;
      const existingApptStart = appt.ts;
      const existingApptEnd = appt.ts + appt.duration * 60 * 1000;
      // Check for overlap: (StartA <= EndB) and (EndA >= StartB)
      return newApptStart < existingApptEnd && newApptEnd > existingApptStart;
    });
    if (conflict) {
      return { appointment: null, conflict: true, message: `Staff member is already booked at this time.` };
    }
    const newAppointment: Appointment = {
      ...state,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };
    await this.create(env, newAppointment);
    return { appointment: newAppointment, conflict: false, message: 'Appointment created successfully.' };
  }
  static async listByDay(env: Env, dayTimestamp: number): Promise<Appointment[]> {
    const allAppointments = (await this.list(env, null, 1000)).items;
    const start = startOfDay(dayTimestamp);
    const end = endOfDay(dayTimestamp);
    return allAppointments.filter(appt => appt.ts >= start.getTime() && appt.ts <= end.getTime());
  }
}
// STAFF ENTITY
export class StaffEntity extends IndexedEntity<Staff> {
  static readonly entityName = "staff";
  static readonly indexName = "staff";
  static readonly initialState: Staff = { id: "", name: "", role: "Admin", department: "", onDuty: false };
  static seedData = MOCK_STAFF;
}
// INVENTORY ENTITY (Mock for Phase 1)
export class InventoryEntity extends IndexedEntity<InventoryItem> {
  static readonly entityName = "inventory";
  static readonly indexName = "inventory";
  static readonly initialState: InventoryItem = { id: "", name: "", quantity: 0, lowStockThreshold: 0 };
  static seedData = MOCK_INVENTORY;
}
// INVOICE ENTITY (Mock for Phase 1)
export class InvoiceEntity extends IndexedEntity<Invoice> {
  static readonly entityName = "invoice";
  static readonly indexName = "invoices";
  static readonly initialState: Invoice = { id: "", patientId: "", amount: 0, status: "Unpaid", dueDate: "", createdAt: 0 };
  static seedData = MOCK_INVOICES;
}
// --- Template Demo Entities (keep for compatibility) ---
export class UserEntity extends IndexedEntity<User> {
  static readonly entityName = "user";
  static readonly indexName = "users";
  static readonly initialState: User = { id: "", name: "" };
  static seedData = MOCK_USERS;
}
export type ChatBoardState = Chat & { messages: ChatMessage[] };
const SEED_CHAT_BOARDS: ChatBoardState[] = MOCK_CHATS.map(c => ({
  ...c,
  messages: MOCK_CHAT_MESSAGES.filter(m => m.chatId === c.id),
}));
export class ChatBoardEntity extends IndexedEntity<ChatBoardState> {
  static readonly entityName = "chat";
  static readonly indexName = "chats";
  static readonly initialState: ChatBoardState = { id: "", title: "", messages: [] };
  static seedData = SEED_CHAT_BOARDS;
  async listMessages(): Promise<ChatMessage[]> {
    const { messages } = await this.getState();
    return messages;
  }
  async sendMessage(userId: string, text: string): Promise<ChatMessage> {
    const msg: ChatMessage = { id: crypto.randomUUID(), chatId: this.id, userId, text, ts: Date.now() };
    await this.mutate(s => ({ ...s, messages: [...s.messages, msg] }));
    return msg;
  }
}