const { prisma } = require('../../config/db');
const { createAuditLog } = require('../../utils/audit');
const { parsePagination, buildMeta } = require('../../utils/pagination');

const createdBySelect = {
  id: true,
  name: true,
  email: true,
  role: true,
};

function serializeRecord(row) {
  if (!row) return row;
  const out = { ...row };
  if (out.amount !== undefined && out.amount !== null) {
    out.amount = Number(out.amount);
  }
  return out;
}

function buildListWhere(query, userRole, userId) {
  const type = query.type || undefined;
  const category = query.category ? String(query.category).trim() : '';
  const search = query.search ? String(query.search).trim() : '';
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;

  const fromOk = from && !Number.isNaN(from.getTime());
  const toOk = to && !Number.isNaN(to.getTime());

  const where = {
    isDeleted: false,
    ...(userRole === 'ANALYST' ? { createdById: userId } : {}),
    ...(type ? { type } : {}),
    ...(category
      ? { category: { contains: category, mode: 'insensitive' } }
      : {}),
    ...(fromOk || toOk
      ? {
          date: {
            ...(fromOk ? { gte: from } : {}),
            ...(toOk
              ? {
                  lte: (() => {
                    const end = new Date(to);
                    end.setHours(23, 59, 59, 999);
                    return end;
                  })(),
                }
              : {}),
          },
        }
      : {}),
    ...(search
      ? {
          OR: [
            { notes: { contains: search, mode: 'insensitive' } },
            { category: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  return where;
}

async function listRecords(query, userRole, userId) {
  const { page, limit, skip } = parsePagination(query);
  const where = buildListWhere(query, userRole, userId);

  const [total, rows] = await prisma.$transaction([
    prisma.financialRecord.count({ where }),
    prisma.financialRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        createdBy: { select: createdBySelect },
      },
    }),
  ]);

  const data = rows.map(serializeRecord);
  return { data, pagination: buildMeta(total, page, limit) };
}

async function getRecordById(id, userRole, userId) {
  const where = {
    id,
    isDeleted: false,
    ...(userRole === 'ANALYST' ? { createdById: userId } : {}),
  };
  const row = await prisma.financialRecord.findFirst({
    where,
    include: {
      createdBy: { select: createdBySelect },
    },
  });
  return serializeRecord(row);
}

async function createRecord(userId, body) {
  const row = await prisma.financialRecord.create({
    data: {
      amount: body.amount,
      type: body.type,
      category: body.category,
      date: body.date,
      notes: body.notes,
      createdById: userId,
    },
    include: {
      createdBy: { select: createdBySelect },
    },
  });
  const record = serializeRecord(row);
  await createAuditLog({
    userId,
    action: 'RECORD_CREATED',
    entityType: 'FinancialRecord',
    entityId: record.id,
    metadata: {
      amount: record.amount,
      type: record.type,
      category: record.category,
    },
  });
  return record;
}

function assertAnalystOwnership(record, userId, userRole) {
  if (userRole === 'ANALYST' && record.createdById !== userId) {
    const err = new Error('Analysts can only modify their own records');
    err.statusCode = 403;
    throw err;
  }
}

async function updateRecord(userId, userRole, id, body) {
  const existing = await prisma.financialRecord.findFirst({
    where: { id, isDeleted: false },
  });
  if (!existing) {
    return null;
  }
  assertAnalystOwnership(existing, userId, userRole);

  const updateData = {
    ...(body.amount !== undefined ? { amount: body.amount } : {}),
    ...(body.type !== undefined ? { type: body.type } : {}),
    ...(body.category !== undefined ? { category: body.category } : {}),
    ...(body.date !== undefined ? { date: body.date } : {}),
    ...(body.notes !== undefined ? { notes: body.notes } : {}),
  };
  const row = await prisma.financialRecord.update({
    where: { id },
    data: updateData,
    include: {
      createdBy: { select: createdBySelect },
    },
  });
  const record = serializeRecord(row);
  await createAuditLog({
    userId,
    action: 'RECORD_UPDATED',
    entityType: 'FinancialRecord',
    entityId: record.id,
    metadata: { updatedFields: Object.keys(updateData) },
  });
  return record;
}

async function softDelete(userId, userRole, id) {
  const existing = await prisma.financialRecord.findFirst({
    where: { id, isDeleted: false },
  });
  if (!existing) {
    return false;
  }
  assertAnalystOwnership(existing, userId, userRole);

  await prisma.financialRecord.update({
    where: { id },
    data: { isDeleted: true },
  });
  await createAuditLog({
    userId,
    action: 'RECORD_DELETED',
    entityType: 'FinancialRecord',
    entityId: id,
    metadata: { softDelete: true },
  });
  return true;
}

module.exports = {
  listRecords,
  getRecordById,
  createRecord,
  updateRecord,
  softDelete,
};
