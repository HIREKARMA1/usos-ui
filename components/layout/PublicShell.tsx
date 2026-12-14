'use client';

import Link from 'next/link';
import { ReactNode } from 'react';
import { ShoppingCart } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { useContent } from '@/hooks/useContent';
import { useAuth } from '@/hooks/useAuth';
import { postAuthPath } from '@/lib/access';

export function AuthShell({ children }: { children: ReactNode }) {
  const common = useContent('common');
  return (
    <div className="flex min-h-dvh flex-col bg-surface-soft">
      <header className="flex shrink-0 items-center justify-between px-4 py-3 sm:px-8">
        <BrandLogo showFull />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </header>
      <main className="flex w-full flex-1 items-center justify-center px-3 py-4 sm:px-4 sm:py-6">
        {children}
      </main>
      <footer className="shrink-0 px-4 py-3 text-center text-xs text-ink-muted">
        {common.brand.poweredBy} · {common.footer.rights}
      </footer>
    </div>
  );
}

const storeNav = [
  { href: '/shop', label: 'Shop' },
  { href: '/#bestsellers', label: 'Best sellers' },
  { href: '/#offers', label: 'Offers' },
  { href: '/#story', label: 'Our story' },
];

export function PublicHeader({
  variant = 'app',
  cartCount = 0,
}: {
  variant?: 'app' | 'store';
  cartCount?: number;
}) {
  const { user, loading, isAuthenticated } = useAuth();
  const accountHref = isAuthenticated && user ? postAuthPath(user) : '/login';
  const store = variant === 'store';
  const badgeLabel = cartCount > 99 ? '99+' : String(cartCount);

  return (
    <header
      className={
        store
          ? 'sticky top-0 z-40 border-b border-[#e6dfd4] bg-[#f6f1e8]/95 text-[#1c2434] backdrop-blur'
          : 'sticky top-0 z-40 border-b border-line/70 bg-surface-card/90 backdrop-blur'
      }
    >
      <div className="page-container flex h-16 items-center justify-between gap-4">
        <div className={store ? '[&_a>span>span:first-child]:!text-[#1c2434]' : undefined}>
          <BrandLogo showFull />
        </div>
        <nav
          className={`hidden items-center gap-7 text-sm font-medium md:flex ${
            store ? 'text-[#3d4654]' : 'text-ink-secondary'
          }`}
        >
          {storeNav.map((item) =>
            item.href.startsWith('/#') ? (
              <a key={item.href} href={item.href} className={store ? 'hover:text-[#1c2434]' : 'hover:text-primary'}>
                {item.label}
              </a>
            ) : (
              <Link key={item.href} href={item.href} className={store ? 'hover:text-[#1c2434]' : 'hover:text-primary'}>
                {item.label}
              </Link>
            )
          )}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle className={store ? 'rounded-full border-[#e6dfd4] bg-transparent hover:bg-white' : undefined} />
          <LanguageSwitcher className="hidden lg:inline-flex" />
          <Link
            href="/shop/cart"
            aria-label={cartCount ? `Cart, ${cartCount} items` : 'Cart'}
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full ${
              store ? 'text-[#1c2434] hover:bg-white' : 'text-ink hover:bg-surface-muted hover:text-primary'
            }`}
          >
            <ShoppingCart className="h-5 w-5" strokeWidth={1.75} />
            {cartCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold leading-none text-white">
                {badgeLabel}
              </span>
            ) : null}
          </Link>
          {!loading ? (
            <Link
              href={accountHref}
              className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-white ${
                store ? 'bg-[#1c2434] hover:bg-[#121820]' : 'bg-primary hover:bg-primary-600'
              }`}
            >
              Account
            </Link>
          ) : null}
        </div>
      </div>
      <nav className="page-container flex gap-4 overflow-x-auto pb-3 text-sm font-medium md:hidden">
        {storeNav.map((item) =>
          item.href.startsWith('/#') ? (
            <a key={item.href} href={item.href} className="shrink-0 hover:underline">
              {item.label}
            </a>
          ) : (
            <Link key={item.href} href={item.href} className="shrink-0 hover:underline">
              {item.label}
            </Link>
          )
        )}
      </nav>
    </header>
  );
}

export function PublicFooter({ variant = 'app' }: { variant?: 'app' | 'store' }) {
  const common = useContent('common');
  const year = new Date().getFullYear();
  const store = variant === 'store';
  return (
    <footer
      id="contact"
      className={store ? 'border-t border-[#e6dfd4] bg-[#f6f1e8] text-[#1c2434]' : 'border-t border-line bg-surface-card'}
    >
      <div className="page-container grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className={store ? '[&_a>span>span:first-child]:!text-[#1c2434]' : undefined}>
            <BrandLogo showFull />
          </div>
          <p className={`mt-3 max-w-xs text-sm ${store ? 'text-[#5c6570]' : 'text-ink-muted'}`}>{common.footer.tagline}</p>
        </div>
        <div>
          <p className={`text-sm font-semibold ${store ? 'text-[#1c2434]' : 'text-ink'}`}>Shop</p>
          <ul className={`mt-3 space-y-2 text-sm ${store ? 'text-[#5c6570]' : 'text-ink-muted'}`}>
            <li>
              <Link href="/shop">All products</Link>
            </li>
            <li>
              <a href="/#bestsellers">Best sellers</a>
            </li>
            <li>
              <a href="/#offers">Offers</a>
            </li>
          </ul>
        </div>
        <div>
          <p className={`text-sm font-semibold ${store ? 'text-[#1c2434]' : 'text-ink'}`}>Company</p>
          <ul className={`mt-3 space-y-2 text-sm ${store ? 'text-[#5c6570]' : 'text-ink-muted'}`}>
            <li>
              <a href="/#story">Our story</a>
            </li>
            <li>
              <a href="/#contact">Contact</a>
            </li>
          </ul>
        </div>
        <div>
          <p className={`text-sm font-semibold ${store ? 'text-[#1c2434]' : 'text-ink'}`}>{common.footer.contact}</p>
          <p className={`mt-3 text-sm ${store ? 'text-[#5c6570]' : 'text-ink-muted'}`}>{common.footer.address}</p>
        </div>
      </div>
      <div className={`border-t py-4 text-center text-xs ${store ? 'border-[#e6dfd4] text-[#6d7580]' : 'border-line text-ink-muted'}`}>
        © {year} {common.brand.short}. {common.footer.rights}
      </div>
    </footer>
  );
}
