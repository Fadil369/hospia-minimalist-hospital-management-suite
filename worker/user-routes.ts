import { Hono } from "hono";
import type { Env } from './core-utils';
import { UserEntity, ChatBoardEntity, PatientEntity, AppointmentEntity, StaffEntity, InventoryEntity, InvoiceEntity } from "./entities";
import { ok, bad, notFound, isStr } from './core-utils';
import type { Appointment, Patient } from "@shared/types";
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
  app.delete('/api/patients/:id', async (c) => {
    const deleted = await PatientEntity.delete(c.env, c.req.param('id'));
    return ok(c, { id: c.req.param('id'), deleted });
  });
  // APPOINTMENTS
  app.get('/api/appointments', async (c) => {
    const page = await AppointmentEntity.list(c.env, c.req.query('cursor') ?? null, 100);
    return ok(c, page);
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
  // STAFF
  app.get('/api/staff', async (c) => {
    const page = await StaffEntity.list(c.env, c.req.query('cursor') ?? null, 100);
    return ok(c, page);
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
  // USERS
  app.get('/api/users', async (c) => {
    const cq = c.req.query('cursor');
    const lq = c.req.query('limit');
    const page = await UserEntity.list(c.env, cq ?? null, lq ? Math.max(1, (Number(lq) | 0)) : undefined);
    return ok(c, page);
  });
  app.post('/api/users', async (c) => {
    const { name } = (await c.req.json()) as { name?: string };
    if (!name?.trim()) return bad(c, 'name required');
    return ok(c, await UserEntity.create(c.env, { id: crypto.randomUUID(), name: name.trim() }));
  });
  // CHATS
  app.get('/api/chats', async (c) => {
    const cq = c.req.query('cursor');
    const lq = c.req.query('limit');
    const page = await ChatBoardEntity.list(c.env, cq ?? null, lq ? Math.max(1, (Number(lq) | 0)) : undefined);
    return ok(c, page);
  });
  app.post('/api/chats', async (c) => {
    const { title } = (await c.req.json()) as { title?: string };
    if (!title?.trim()) return bad(c, 'title required');
    const created = await ChatBoardEntity.create(c.env, { id: crypto.randomUUID(), title: title.trim(), messages: [] });
    return ok(c, { id: created.id, title: created.title });
  });
  // MESSAGES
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
  // DELETE: Users
  app.delete('/api/users/:id', async (c) => ok(c, { id: c.req.param('id'), deleted: await UserEntity.delete(c.env, c.req.param('id')) }));
  app.post('/api/users/deleteMany', async (c) => {
    const { ids } = (await c.req.json()) as { ids?: string[] };
    const list = ids?.filter(isStr) ?? [];
    if (list.length === 0) return bad(c, 'ids required');
    return ok(c, { deletedCount: await UserEntity.deleteMany(c.env, list), ids: list });
  });
  // DELETE: Chats
  app.delete('/api/chats/:id', async (c) => ok(c, { id: c.req.param('id'), deleted: await ChatBoardEntity.delete(c.env, c.req.param('id')) }));
  app.post('/api/chats/deleteMany', async (c) => {
    const { ids } = (await c.req.json()) as { ids?: string[] };
    const list = ids?.filter(isStr) ?? [];
    if (list.length === 0) return bad(c, 'ids required');
    return ok(c, { deletedCount: await ChatBoardEntity.deleteMany(c.env, list), ids: list });
  });
}