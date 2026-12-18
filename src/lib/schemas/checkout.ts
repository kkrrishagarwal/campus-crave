import { z } from "zod";

export const addressSchema = z.object({
  label: z.string().trim().min(2, "Enter an address label (e.g. Hostel Room)"),
  addressType: z.enum(["hostel", "pg", "home", "custom"]).default("hostel"),
  hostelOrBlock: z
    .string()
    .trim()
    .min(2, "Enter your hostel, block, or academic building"),
  roomOrLandmark: z
    .string()
    .trim()
    .min(1, "Enter room number or nearby landmark"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  instructions: z.string().trim().max(200, "Max 200 characters").optional(),
});

export const checkoutSchema = z.object({
  hostelOrBlock: z
    .string()
    .trim()
    .min(2, "Enter your hostel, block, or academic building"),
  roomOrLandmark: z
    .string()
    .trim()
    .min(1, "Enter room number or nearby landmark"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  paymentMethod: z.enum(["UPI", "CARD", "COD"]),
  instructions: z.string().trim().max(200, "Max 200 characters").optional(),
});

export type AddressFormValues = z.infer<typeof addressSchema>;
export type CheckoutFormValues = z.infer<typeof checkoutSchema>;
