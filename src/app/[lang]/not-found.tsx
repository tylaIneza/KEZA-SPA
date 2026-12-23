import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h-display mt-4 text-5xl">Page not found</h1>
      <p className="mt-3 text-mist">The page you are looking for does not exist. · Iyi paji ntiboneka. · Page introuvable.</p>
      <Link href="/" className="btn-gold mt-8">KEZA SPA</Link>
    </section>
  );
}
