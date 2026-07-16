import type { UserRole } from "@/lib/types";

export interface NavItem {
  label: string;
  href: string;
  icon: string; // Material Symbols Outlined name
  roles?: UserRole[]; // if set, only these roles see the item
}

export const navItems: NavItem[] = [
  { label: "แดชบอร์ด", href: "/dashboard", icon: "dashboard" },
  { label: "ผู้ช่วย AI", href: "/chat", icon: "smart_toy" },
  { label: "ฐานความรู้", href: "/knowledge", icon: "library_books" },
  { label: "Ticket", href: "/tickets", icon: "confirmation_number" },
  { label: "คำตอบสำเร็จรูป", href: "/canned-responses", icon: "quickreply", roles: ["ADMIN", "AGENT"] },
  { label: "วิเคราะห์ข้อมูล", href: "/analytics", icon: "analytics", roles: ["ADMIN", "AGENT"] },
  { label: "ผู้ดูแลระบบ", href: "/admin", icon: "admin_panel_settings", roles: ["ADMIN"] },
  { label: "ตั้งค่า", href: "/settings", icon: "settings" },
];
