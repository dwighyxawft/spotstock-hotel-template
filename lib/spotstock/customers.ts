import "server-only";
import { z } from "zod";
import { spotstockClient } from "./client";

const SUBJECT_PATTERN = /^[A-Za-z0-9._:@-]+$/;

const onboardCustomerSchema = z.object({
  customer_subject: z
    .string()
    .min(1)
    .max(100)
    .refine((s) => SUBJECT_PATTERN.test(s), "Invalid customer subject"),
  name: z.string().min(1).max(255),
  email: z.string().email().max(255).nullable().optional(),
  phone: z.string().max(32).nullable().optional(),
});

const onboardResponseSchema = z.object({
  data: z.object({
    customer_subject: z.string(),
    status: z.string(),
  }),
});

export type OnboardCustomerInput = z.infer<typeof onboardCustomerSchema>;
export type OnboardCustomerResult = {
  created: boolean;
  customer: { customer_subject: string; status: string };
};

/**
 * POST /customers (capability: customers.onboard)
 * 201 = customer created; 200 = this application's existing link returned
 * unchanged (the profile is NOT updated); 403 = capability missing;
 * 409 = contact conflict or revoked subject; 422 = invalid input.
 */
export async function onboardCustomer(input: OnboardCustomerInput): Promise<OnboardCustomerResult> {
  const validated = onboardCustomerSchema.parse(input);

  const phoneDigits = validated.phone ? validated.phone.replace(/\D/g, "") : null;

  const body = {
    customer_subject: validated.customer_subject,
    name: validated.name,
    email: validated.email ?? null,
    phone: phoneDigits || null,
  };

  const res = await spotstockClient.post<{ data: { customer_subject: string; status: string } }>(
    "/customers",
    body
  );

  const parsed = onboardResponseSchema.parse(res);
  return {
    created: true, // status code handled upstream; a 2xx means the link exists
    customer: parsed.data,
  };
}
