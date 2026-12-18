import { z } from "zod";

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  collegeName: z.string().trim().min(2, "Enter your college name"),
  hostelOrBlock: z.string().trim().min(2, "Enter your hostel or block"),
  roomNumber: z.string().trim().min(1, "Enter your room number"),
  rollNumber: z.string().trim().min(2, "Enter your roll number"),
});

export type ProfileFormValues = z.infer<typeof profileSchema>;
