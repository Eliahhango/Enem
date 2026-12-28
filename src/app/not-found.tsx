import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center space-y-3">
      <p className="text-xs font-mono text-zinc-400">404</p>
      <h1 className="text-lg font-semibold text-zinc-900">Page not found</h1>
      <p className="text-xs text-zinc-500">
        The page you requested does not exist in this workspace.
      </p>
      <div>
        <Link
          href="/"
          className="inline-block px-3.5 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium"
        >
          Back to Overview
        </Link>
      </div>
    </div>
  );
}
