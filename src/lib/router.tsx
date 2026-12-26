import { useSyncExternalStore } from "react";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function navigate(
  to: string,
  options: { replace?: boolean } = {},
): void {
  if (options.replace) {
    window.history.replaceState(null, "", to);
  } else {
    window.history.pushState(null, "", to);
  }
  emit();
  if (!to.includes("#")) {
    window.scrollTo({ top: 0 });
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("popstate", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("popstate", callback);
  };
}

function getSnapshot(): string {
  return window.location.pathname + window.location.search;
}

export function useLocation(): {
  pathname: string;
  search: string;
  locationKey: string;
} {
  const locationKey = useSyncExternalStore(subscribe, getSnapshot, () => "/");
  const questionMark = locationKey.indexOf("?");
  const pathname = questionMark === -1 ? locationKey : locationKey.slice(0, questionMark);
  const search = questionMark === -1 ? "" : locationKey.slice(questionMark);
  return { pathname, search, locationKey };
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children: ReactNode;
};

export function Link({ href, children, onClick, ...rest }: LinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    if (event.currentTarget.target && event.currentTarget.target !== "_self") {
      return;
    }
    if (!href.startsWith("/")) {
      return;
    }
    event.preventDefault();
    navigate(href);
  };

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
