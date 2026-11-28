export function InitializationPage() {
  return (
    <section className="w-full max-w-3xl" aria-labelledby="welcome-heading">
      <p className="mb-7 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
        <span
          className="size-1.5 rounded-full bg-emerald-600"
          aria-hidden="true"
        />
        Giao diện đã sẵn sàng
      </p>
      <h1
        id="welcome-heading"
        className="text-4xl leading-tight font-semibold tracking-tight text-stone-900 sm:text-6xl"
      >
        Coffee Shop
        <br />
        <span className="text-amber-900">Management System</span>
      </h1>
      <p className="mt-7 max-w-xl text-lg leading-relaxed text-stone-600">
        Không gian quản lý quán cà phê của bạn.
      </p>
      <div className="mt-10 max-w-xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 className="font-medium text-stone-900">Khởi động thành công</h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">
          Bộ khung giao diện đang hoạt động. Các chức năng nghiệp vụ sẽ được bổ
          sung trong giai đoạn tiếp theo.
        </p>
      </div>
    </section>
  );
}
