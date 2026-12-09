import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-5 text-center">
      <h1 className="text-4xl font-semibold">Page not found</h1>
      <p className="mt-3 text-sm">The page you are looking for does not exist or has not been built yet.</p>
      <Link to="/" className="mt-6 rounded-full bg-forest px-6 py-3 text-sm font-semibold text-cream">
        Back to Home
      </Link>
    </main>
  );
}