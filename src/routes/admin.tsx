import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteDataset,
  isAdmin,
  loadDataset,
  saveDataset,
  setAdmin,
  type Dataset,
} from "@/lib/dataset-store";
import {
  ArrowRight,
  FileSpreadsheet,
  LogOut,
  Trash2,
  Upload,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "پنل ادمین — دستیار بازرگانی" },
      {
        name: "description",
        content: "مدیریت دیتاست اکسل برای چت‌بات تحلیل بازرگانی.",
      },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAuthed(isAdmin());
    setReady(true);
  }, []);

  if (!ready) return null;
  return (
    <div className="min-h-screen bg-background">
      <Toaster richColors position="top-center" dir="rtl" />
      {authed ? (
        <AdminPanel onLogout={() => setAuthed(false)} />
      ) : (
        <AdminLogin onSuccess={() => setAuthed(true)} />
      )}
    </div>
  );
}

function AdminLogin({ onSuccess }: { onSuccess: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === "admin" && password === "admin") {
      setAdmin(true);
      onSuccess();
    } else {
      setErr("نام کاربری یا رمز عبور اشتباه است");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-5 rounded-2xl border bg-card p-7 shadow-sm"
      >
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">ورود به پنل ادمین</h1>
          <p className="text-sm text-muted-foreground">
            برای مدیریت دیتاست وارد شوید.
          </p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="u">نام کاربری</Label>
            <Input
              id="u"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p">رمز عبور</Label>
            <Input
              id="p"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              dir="ltr"
            />
          </div>
        </div>
        {err && (
          <p className="text-sm text-destructive">{err}</p>
        )}
        <Button type="submit" className="w-full">
          ورود
        </Button>
        <Link
          to="/"
          className="block text-center text-xs text-muted-foreground hover:text-foreground"
        >
          بازگشت به چت
        </Link>
      </form>
    </div>
  );
}

function AdminPanel({ onLogout }: { onLogout: () => void }) {
  const navigate = useNavigate();
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setDataset(loadDataset());
    const sync = () => setDataset(loadDataset());
    window.addEventListener("dataset-changed", sync);
    return () => window.removeEventListener("dataset-changed", sync);
  }, []);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
        defval: null,
        raw: false,
      });
      if (rows.length === 0) {
        toast.error("فایل اکسل خالی است");
        return;
      }
      const columns = Object.keys(rows[0]);
      const ds: Dataset = {
        fileName: file.name,
        sheetName,
        columns,
        rows,
        uploadedAt: Date.now(),
      };
      saveDataset(ds);
      setDataset(ds);
      toast.success(
        `دیتاست بارگذاری شد — ${rows.length.toLocaleString("fa-IR")} ردیف`,
      );
    } catch (e) {
      toast.error("خطا در خواندن فایل اکسل");
      console.error(e);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = () => {
    if (!confirm("دیتاست فعلی حذف شود؟")) return;
    deleteDataset();
    setDataset(null);
    toast.success("دیتاست حذف شد");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">پنل ادمین</h1>
          <p className="text-sm text-muted-foreground">
            مدیریت دیتاست اکسل برای دستیار هوشمند بازرگانی.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/" })}
          >
            <ArrowRight className="ml-1 size-4 rtl:rotate-180" />
            بازگشت به چت
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAdmin(false);
              onLogout();
            }}
          >
            <LogOut className="ml-1 size-4" />
            خروج
          </Button>
        </div>
      </header>

      <section className="space-y-6">
        <div className="rounded-2xl border bg-card p-6">
          <h2 className="mb-1 text-base font-semibold">دیتاست فعال</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            تنها یک دیتاست در هر زمان فعال است. با بارگذاری فایل جدید جایگزین می‌شود.
          </p>

          {dataset ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-background p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FileSpreadsheet className="size-5" />
                </div>
                <div>
                  <div className="font-medium">{dataset.fileName}</div>
                  <div className="text-xs text-muted-foreground">
                    شیت: {dataset.sheetName} •{" "}
                    {dataset.rows.length.toLocaleString("fa-IR")} ردیف •{" "}
                    {dataset.columns.length} ستون
                  </div>
                </div>
              </div>
              <Button variant="destructive" size="sm" onClick={handleDelete}>
                <Trash2 className="ml-1 size-4" />
                حذف
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              دیتاستی بارگذاری نشده است.
            </div>
          )}
        </div>

        <div className="rounded-2xl border bg-card p-6">
          <h2 className="mb-1 text-base font-semibold">بارگذاری فایل جدید</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            فایل .xlsx یا .xls شامل دیتای خام سفارشات/قراردادها را انتخاب کنید.
            ردیف اول باید شامل نام ستون‌ها باشد.
          </p>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-background px-6 py-10 text-center transition-colors hover:border-primary hover:bg-accent/30">
            <Upload className="size-6 text-primary" />
            <span className="text-sm font-medium">
              {uploading ? "در حال پردازش..." : "برای انتخاب فایل اکسل کلیک کنید"}
            </span>
            <span className="text-xs text-muted-foreground">
              فرمت‌های پشتیبانی‌شده: .xlsx، .xls، .csv
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </section>
    </div>
  );
}
