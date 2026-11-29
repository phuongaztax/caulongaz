export default function LayoutXacThuc({ children }: LayoutProps<'/'>) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-sky-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div aria-hidden className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-emerald-600 text-2xl text-white shadow">
            🏸
          </div>
          <h1 className="text-xl font-bold text-slate-900">Sân cầu lông</h1>
          <p className="text-sm text-slate-500">Đặt sân nhanh, quản lý sân dễ dàng</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">{children}</div>
      </div>
    </div>
  );
}
