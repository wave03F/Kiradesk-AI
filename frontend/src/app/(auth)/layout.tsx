import { Bot, MessagesSquare, BookOpen, Ticket } from "lucide-react";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-ink-50">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-brand-600 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-semibold">KiraDesk</p>
            <p className="text-sm text-brand-100">AI IT Support & Knowledge</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-3xl font-semibold leading-snug">
            แก้ปัญหา IT ได้เร็วขึ้น ด้วยผู้ช่วย AI
          </h2>
          <p className="mt-4 text-brand-100">
            แชทช่วยวิเคราะห์ปัญหา ค้นฐานความรู้ และเปิด Ticket อัตโนมัติ
            รวมทุกงานซัพพอร์ตไว้ในที่เดียว
          </p>

          <div className="mt-10 space-y-4">
            <Feature icon={<MessagesSquare className="h-5 w-5" />} text="ผู้ช่วย AI ตอบพร้อมอ้างอิงฐานความรู้" />
            <Feature icon={<BookOpen className="h-5 w-5" />} text="จัดการเอกสารและ FAQ ด้วยระบบ RAG" />
            <Feature icon={<Ticket className="h-5 w-5" />} text="เปิด Ticket และจัดหมวดหมู่อัตโนมัติ" />
          </div>
        </div>

        <p className="relative z-10 text-sm text-brand-200">
          © {new Date().getFullYear()} KiraDesk AI
        </p>

        {/* subtle decoration */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-16 right-10 h-56 w-56 rounded-full bg-white/5" />
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}

function Feature({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15">{icon}</div>
      <span className="text-sm text-brand-50">{text}</span>
    </div>
  );
}
