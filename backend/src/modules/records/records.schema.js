const { z } = require('zod');

const RecordTypeEnum = z.enum(['INCOME', 'EXPENSE']);

const createRecordSchema = z.object({
  amount: z.coerce.number().positive('Amount must be positive'),
  type: RecordTypeEnum,
  category: z.string().min(1, 'Category is required'),
  date: z.coerce.date({ invalid_type_error: 'Invalid date' }),
  notes: z.string().optional(),
});

const updateRecordSchema = z
  .object({
    amount: z.coerce.number().positive().optional(),
    type: RecordTypeEnum.optional(),
    category: z.string().min(1).optional(),
    date: z.coerce.date().optional(),
    notes: z.string().nullable().optional(),
  })
  .refine(
    (data) =>
      data.amount !== undefined ||
      data.type !== undefined ||
      data.category !== undefined ||
      data.date !== undefined ||
      data.notes !== undefined,
    { message: 'At least one field must be provided' },
  );

module.exports = {
  createRecordSchema,
  updateRecordSchema,
};
