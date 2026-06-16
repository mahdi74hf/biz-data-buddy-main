import { createFileRoute, Link } from "@tanstack/react-router";
import { ChatWindow } from "@/components/ChatWindow";
import { Shield } from "lucide-react";
import pecoLogo from "@/assets/peco-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "دستیار هوشمند بازرگانی و قراردادها" },
      {
        name: "description",
        content:
          "چت‌بات هوش مصنوعی برای پاسخ به سوالات تحلیلی روی دیتاست اکسل شرکت — سفارشات، وندورها، قراردادها.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="flex h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b bg-card px-6 py-3">
        <div className="flex items-center gap-3">
          <img src={pecoLogo.url} alt="PECO" className="size-10 object-contain" />
          <div>
            <h1 className="text-base font-semibold leading-tight">
              دستیار هوشمند بازرگانی
            </h1>
            <p className="text-xs text-muted-foreground">
              تحلیل دیتاست اکسل سفارشات و قراردادها
            </p>
          </div>
        </div>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 rounded-md border bg-background px-3 py-1.5 text-sm text-foreground transition-colors hover:bg-accent"
        >
          <Shield className="size-4" />
          پنل ادمین
        </Link>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col overflow-hidden">
        <ChatWindow />
      </main>
    </div>
  );
}
