const { z } = require('zod');
const { passwordSchema } = require('../auth/auth.schema');

const RoleEnum = z.enum(['VIEWER', 'ANALYST', 'ADMIN']);

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: passwordSchema,
  role: RoleEnum,
});

const updateUserSchema = z
  .object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'At least one of name or email must be provided',
  });

const updateRoleSchema = z.object({
  role: RoleEnum,
});

const updateStatusSchema = z.object({
  isActive: z.boolean(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  updateRoleSchema,
  updateStatusSchema,
};
