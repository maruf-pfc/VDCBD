import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getInstructorPhoto(name?: string | null, customUrl?: string | null): string {
  if (customUrl && typeof customUrl === "string" && customUrl.trim().length > 0) {
    return customUrl.trim();
  }
  if (!name || typeof name !== "string" || !name.trim()) {
    return "/partners/Male.png";
  }

  const clean = name.trim().toLowerCase();

  // Known team leadership & instructors
  if (clean.includes("zahidul") || clean.includes("shovo")) {
    return "/partners/Engr. Zahidul Islam.png";
  }
  if (clean.includes("misho") || clean.includes("mahmodul")) {
    return "/partners/Mahmodul Hoque Misho.jpg";
  }
  if (clean.includes("nazmul")) {
    return "/partners/Md. Nazmul Hasan.jpeg";
  }
  if (clean.includes("tanvir") || clean.includes("ratul")) {
    return "/partners/MD. TANVIR AHMED RATUL.jpeg";
  }
  if (clean.includes("maruf")) {
    return "/partners/Md. Maruf Sarker.png";
  }
  if (clean.includes("tushar")) {
    return "/partners/Tushar Ahammed Khan.jpg";
  }

  // Female instructors & team
  if (
    clean.includes("nusrat") ||
    clean.includes("tanzila") ||
    clean.includes("lailo") ||
    clean.includes("farzana") ||
    clean.includes("fariha") ||
    clean.includes("akter") ||
    clean.includes("jahan") ||
    clean.includes("begum")
  ) {
    return "/partners/Female.png";
  }

  return "/partners/Male.png";
}
