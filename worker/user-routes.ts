import { Hono } from "hono";
import type { Env } from './core-utils';
import { UserEntity, ChatBoardEntity, PatientEntity, AppointmentEntity, StaffEntity, InventoryEntity, InvoiceEntity } from "./entities";
import { ok, bad, notFound, isStr } from './core-utils';
import type { Appointment, Patient, Staff, InventoryItem, Invoice } from "@shared/types";
import { isWithinInterval, startOfToday, endOfToday } from 'date-fns';
export function userRoutes(app: Hono<{ Bindings: Env }>) {
  // Ensure all entities are seeded on first request
  app.use('/api/*', async (c, next) => {
    await Promise.all([
      UserEntity.ensureSeed(c.env),
      ChatBoardEntity.ensureSeed(c.env),
      PatientEntity.ensureSeed(c.env),
      AppointmentEntity.ensureSeed(c.env),
      StaffEntity.ensureSeed(c.env),
      InventoryEntity.ensureSeed(c.env),
      InvoiceEntity.ensureSeed(c.env),
    ]);
    await next();
  });
  // --- Hospia API Routes ---
  // PATIENTS
  app.get('/api/patients', async (c) => {
    const page = await PatientEntity.list(c.env, c.req.query('cursor') ?? null, 100);
    return ok(c, page);
  });
  app.get('/api/patients/:id', async (c) => {
    const patient = await new PatientEntity(c.env, c.req.param('id')).getState();
    if (!patient.id) return notFound(c, 'Patient not found');
    return ok(c, patient);
  });
  app.post('/api/patients', async (c) => {
    const body = await c.req.json<Omit<Patient, 'id' | 'createdAt'>>();
    if (!body.name || !body.dob) return bad(c, 'Name and Date of Birth are required');
    const newPatient: Patient = { ...body, id: crypto.randomUUID(), createdAt: Date.now() };
    const created = await PatientEntity.create(c.env, newPatient);
    return ok(c, created);
  });
  app.patch('/api/patients/:id', async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json<{ notes?: string }>();
    if (typeof body.notes !== 'string') return bad(c, 'Notes must be a string');
    const patientEntity = new PatientEntity(c.env, id);
    if (!(await patientEntity.exists())) return notFound(c, 'Patient not found');
    await patientEntity.patch({ notes: body.notes });
    const updatedPatient = await patientEntity.getState();
    return ok(c, updatedPatient);
  });
  app.delete('/api/patients/:id', async (c) => {
    const deleted = await PatientEntity.delete(c.env, c.req.param('id'));
    return ok(c, { id: c.req.param('id'), deleted });
  });
  // APPOINTMENTS
  app.get('/api/appointments', async (c) => {
    const page = await AppointmentEntity.list(c.env, c.req.query('cursor') ?? null, 100);
    return ok(c, page);
  });
  app.get('/api/appointments/reminders', async (c) => {
    const allAppointments = (await AppointmentEntity.list(c.env, null, 1000)).items;
    const todayStart = startOfToday();
    const todayEnd = endOfToday();
    const reminders = allAppointments.filter(a =>
      a.status === 'Scheduled' && isWithinInterval(new Date(a.ts), { start: todayStart, end: todayEnd })
    );
    return ok(c, reminders);
  });
  app.get('/api/appointments/by-day/:day', async (c) => {
    const dayTimestamp = parseInt(c.req.param('day'), 10);
    if (isNaN(dayTimestamp)) return bad(c, 'Invalid day timestamp');
    const appointments = await AppointmentEntity.listByDay(c.env, dayTimestamp);
    return ok(c, appointments);
  });
  app.post('/api/appointments', async (c) => {
    const body = await c.req.json<Omit<Appointment, 'id' | 'createdAt'>>();
    if (!body.patientId || !body.staffId || !body.ts) return bad(c, 'Patient, Staff, and Timestamp are required');
    const result = await AppointmentEntity.createWithConflictCheck(c.env, body);
    if (result.conflict) {
      return bad(c, result.message);
    }
    return ok(c, result.appointment);
  });
  app.post('/api/appointments/availability', async (c) => {
    const { staffId, start, end } = await c.req.json<{ staffId: string, start: number, end: number }>();
    if (!staffId || !start || !end) return bad(c, 'staffId, start, and end timestamps are required');
    const availability = await AppointmentEntity.getStaffAvailability(c.env, staffId, start, end);
    return ok(c, availability);
  });
  // STAFF
  app.get('/api/staff', async (c) => {
    const { department, role } = c.req.query();
    const page = await StaffEntity.list(c.env, null, 100);
    let items = page.items;
    if (department && department !== 'all') items = items.filter(s => s.department === department);
    if (role && role !== 'all') items = items.filter(s => s.role === role);
    return ok(c, { ...page, items });
  });
  app.get('/api/staff/:id/schedule', async (c) => {
    const staffId = c.req.param('id');
    const day = c.req.query('day');
    if (!day) return bad(c, 'day timestamp query param is required');
    const dayTs = parseInt(day, 10);
    if (isNaN(dayTs)) return bad(c, 'Invalid day timestamp');
    const schedule = await StaffEntity.getSchedule(c.env, staffId, dayTs);
    return ok(c, schedule);
  });
  // INVENTORY
  app.get('/api/inventory', async (c) => {
    const { search, lowStock } = c.req.query();
    const page = await InventoryEntity.list(c.env, null, 100);
    let items = page.items;
    if (search) items = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));
    if (lowStock === 'true') items = items.filter(i => i.quantity < i.lowStockThreshold);
    return ok(c, { ...page, items });
  });
  // INVOICES
  app.get('/api/invoices', async (c) => {
    const { patientId, status } = c.req.query();
    const page = await InvoiceEntity.list(c.env, null, 100);
    let items = page.items;
    if (patientId) items = items.filter(i => i.patientId === patientId);
    if (status && status !== 'all') items = items.filter(i => i.status === status);
    return ok(c, { ...page, items });
  });
  app.get('/api/invoices/:id', async (c) => {
    const invoice = await new InvoiceEntity(c.env, c.req.param('id')).getState();
    if (!invoice.id) return notFound(c, 'Invoice not found');
    return ok(c, invoice);
  });
  // DASHBOARD STATS
  app.get('/api/stats', async (c) => {
    const [patients, appointments, staff, inventory] = await Promise.all([
      PatientEntity.list(c.env, null, 1000),
      AppointmentEntity.list(c.env, null, 1000),
      StaffEntity.list(c.env, null, 1000),
      InventoryEntity.list(c.env, null, 1000),
    ]);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayEnd = todayStart + 24 * 60 * 60 * 1000 -1;
    const todaysAppointments = appointments.items.filter(a => a.ts >= todayStart && a.ts <= todayEnd && a.status === 'Scheduled');
    const openBeds = 42; // Mock data
    const lowStockItems = inventory.items.filter(i => i.quantity < i.lowStockThreshold).length;
    return ok(c, {
      totalPatients: patients.items.length,
      todaysAppointments: todaysAppointments.length,
      openBeds,
      lowStockItems,
    });
  });
  // --- Template Demo Routes (preserved) ---
  app.get('/api/test', (c) => c.json({ success: true, data: { name: 'CF Workers Demo' }}));
  app.get('/api/users', async (c) => ok(c, await UserEntity.list(c.env, c.req.query('cursor') ?? null, 10)));
  app.post('/api/users', async (c) => {
    const { name } = (await c.req.json()) as { name?: string };
    if (!name?.trim()) return bad(c, 'name required');
    return ok(c, await UserEntity.create(c.env, { id: crypto.randomUUID(), name: name.trim() }));
  });
  app.get('/api/chats', async (c) => ok(c, await ChatBoardEntity.list(c.env, c.req.query('cursor') ?? null, 10)));
  app.post('/api/chats', async (c) => {
    const { title } = (await c.req.json()) as { title?: string };
    if (!title?.trim()) return bad(c, 'title required');
    const created = await ChatBoardEntity.create(c.env, { id: crypto.randomUUID(), title: title.trim(), messages: [] });
    return ok(c, { id: created.id, title: created.title });
  });
  app.get('/api/chats/:chatId/messages', async (c) => {
    const chat = new ChatBoardEntity(c.env, c.req.param('chatId'));
    if (!await chat.exists()) return notFound(c, 'chat not found');
    return ok(c, await chat.listMessages());
  });
  app.post('/api/chats/:chatId/messages', async (c) => {
    const chatId = c.req.param('chatId');
    const { userId, text } = (await c.req.json()) as { userId?: string; text?: string };
    if (!isStr(userId) || !text?.trim()) return bad(c, 'userId and text required');
    const chat = new ChatBoardEntity(c.env, chatId);
    if (!await chat.exists()) return notFound(c, 'chat not found');
    return ok(c, await chat.sendMessage(userId, text.trim()));
  });
}