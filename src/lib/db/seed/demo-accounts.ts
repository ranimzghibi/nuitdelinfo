import type { Avatar } from "@/features/identity/schema";

/** Fictional demo users (data is badged "Demo data" in the UI). Shared password for the jury demo. */
export const DEMO_PASSWORD = "oceanpulse";

export const DEMO_USERS: Array<{
  key: string;
  email: string;
  name: string;
  role: string;
  avatar: Avatar;
  gearLevel: "beginner" | "intermediate" | "expert";
}> = [
  { key: "lina", email: "lina@oceanpulse.demo", name: "Lina", role: "Owner · Hammamet Ocean Guardians", avatar: "turtle", gearLevel: "beginner" },
  { key: "youssef", email: "youssef@oceanpulse.demo", name: "Youssef", role: "Organizer · Hammamet Ocean Guardians", avatar: "sailboat", gearLevel: "intermediate" },
  { key: "amira", email: "amira@oceanpulse.demo", name: "Amira", role: "Member · Hammamet Ocean Guardians", avatar: "shell", gearLevel: "beginner" },
  { key: "marc", email: "marc@oceanpulse.demo", name: "Marc", role: "Owner · Basque Coast Riders", avatar: "waves", gearLevel: "expert" },
  { key: "ines", email: "ines@oceanpulse.demo", name: "Inès", role: "Organizer · Basque Coast Riders", avatar: "fish", gearLevel: "intermediate" },
  { key: "sami", email: "sami@oceanpulse.demo", name: "Sami", role: "Owner · Sousse Blue Wave", avatar: "anchor", gearLevel: "beginner" },
];

export const DEMO_ACCOUNTS = DEMO_USERS.slice(0, 4).map((u) => ({
  email: u.email,
  password: DEMO_PASSWORD,
  name: u.name,
  role: u.role,
}));
