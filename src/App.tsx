import { useEffect } from "react";
import { useDocumentTitle } from "@/lib/hooks";
import { Link, useLocation } from "@/lib/router";
import { CertificatePage } from "@/pages/CertificatePage";
import { HomePage } from "@/pages/HomePage";
import { PlayPage } from "@/pages/PlayPage";
import { SurvivorsPage } from "@/pages/SurvivorsPage";

function NotFoundPage() {
  useDocumentTitle("Page not found — The Last Human");
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-5 text-center">
      <p className="text-xs font-extrabold tracking-[0.24em] text-muted">
        404 · LOST IN THE WORLD
      </p>
      <h1 className="text-4xl font-extrabold sm:text-5xl">
        This page didn&apos;t survive.
      </h1>
      <p className="max-w-md text-base leading-7 text-muted">
        The page you were looking for doesn&apos;t exist. Head back home and
        check your run.
      </p>
      <Link href="/" className="btn-pop mt-2 bg-gold px-7 py-3 text-sm">
        Back to home →
      </Link>
    </div>
  );
}

export function App() {
  const { pathname } = useLocation();

  let page;
  switch (pathname) {
    case "/":
      page = <HomePage />;
      break;
    case "/play":
      page = <PlayPage />;
      break;
    case "/survivors":
      page = <SurvivorsPage />;
      break;
    case "/certificate":
      page = <CertificatePage />;
      break;
    default:
      page = <NotFoundPage />;
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {page}
    </>
  );
}
