import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <section aria-labelledby="not-found-heading">
      <p className="mb-4 text-sm font-medium text-amber-900">404</p>
      <h1
        id="not-found-heading"
        className="text-3xl font-semibold tracking-tight"
      >
        Không tìm thấy trang
      </h1>
      <p className="mt-4 text-stone-600">Đường dẫn này chưa có nội dung.</p>
      <Link
        to="/"
        className="mt-8 inline-flex rounded-lg bg-stone-800 px-5 py-3 text-sm font-medium text-white hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-800"
      >
        Về trang chủ
      </Link>
    </section>
  );
}
