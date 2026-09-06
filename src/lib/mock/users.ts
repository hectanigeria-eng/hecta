import type { User } from "@/lib/types";

export const MOCK_USERS: User[] = [
  {
    id: "anonymous",
    personaId: "anonymous",
    name: "Guest",
    identityVerified: false,
    landlordVerified: false,
    status: "active",
  },
  {
    id: "user-tunde",
    personaId: "tenant",
    name: "Tunde Bakare",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
    intentProfile: {
      timeline: "within_1_month",
      paymentPlan: "full",
    },
  },
  {
    id: "user-amaka",
    personaId: "landlord",
    name: "Amaka Obi",
    identityVerified: true,
    landlordVerified: true,
    status: "active",
  },
  {
    id: "user-admin",
    personaId: "admin",
    name: "Hecta Admin",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
  },
  // Extra seeker users — authors of the seeded applications in activity.ts.
  {
    id: "user-chidi",
    personaId: "tenant",
    name: "Chidi Eze",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
    intentProfile: {
      timeline: "immediate",
      paymentPlan: "full",
    },
  },
  {
    id: "user-fatima",
    personaId: "tenant",
    name: "Fatima Suleiman",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
    intentProfile: {
      timeline: "exploring",
      paymentPlan: "instalments",
    },
  },
  // Tenant whose identity check is still waiting on admin review — backs the
  // pending row in the admin's tenant verification queue.
  {
    id: "user-ngozi",
    personaId: "tenant",
    name: "Ngozi Okafor",
    identityVerified: false,
    landlordVerified: false,
    status: "active",
  },
  // Extra landlord — owns the pending (unverified) verification submission.
  {
    id: "user-emeka",
    personaId: "landlord",
    name: "Emeka Nwachukwu",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
  },
  // Seed landlords backing rows 3–36 of the listing inventory.
  {
    id: "ll-seed-1",
    personaId: "landlord",
    name: "Bola Adesanya",
    identityVerified: true,
    landlordVerified: true,
    status: "active",
  },
  {
    id: "ll-seed-2",
    personaId: "landlord",
    name: "Ifeoma Chukwu",
    identityVerified: true,
    landlordVerified: true,
    status: "active",
  },
  {
    id: "ll-seed-3",
    personaId: "landlord",
    name: "Suleiman Danjuma",
    identityVerified: true,
    landlordVerified: true,
    status: "active",
  },
];
