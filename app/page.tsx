'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ProductArt } from '@/components/landing/ProductArt';
import {
  bestSellerIds,
  productById,
  shopCategories,
  storeProducts,
  type ProductId,
} from '@/components/landing/catalog';
import { PublicFooter, PublicHeader } from '@/components/layout/PublicShell';
import { api } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

type LiveProduct = {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  stock_count?: number;
};

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function countCartUnits(cart: { items?: Array<{ quantity?: number }> } | null | undefined) {
  return (cart?.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
}

function shopHref(query?: string) {
  if (!query?.trim()) return '/shop';
  return `/shop?q=${encodeURIComponent(query.trim())}`;
}

function findLiveMatch(live: LiveProduct[], needle: string) {
  const q = needle.trim().toLowerCase();
  if (!q) return undefined;
  return (
    live.find((p) => p.name.toLowerCase() === q) ||
    live.find((p) => p.name.toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q)) ||
    live.find((p) => (p.description || '').toLowerCase().includes(q))
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [filter, setFilter] = useState<ProductId[] | null>(null);
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [liveProducts, setLiveProducts] = useState<LiveProduct[]>([]);
  const [addingId, setAddingId] = useState<ProductId | null>(null);
  const cartSyncRef = useRef(0);

  const visible = useMemo(
    () => (filter ? storeProducts.filter((item) => filter.includes(item.id)) : storeProducts),
    [filter]
  );

  useEffect(() => {
    api
      .getShopProducts()
      .then((rows) => setLiveProducts(Array.isArray(rows) ? rows : []))
      .catch(() => setLiveProducts([]));
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      cartSyncRef.current += 1;
      setCartCount(0);
      return;
    }
    const syncId = ++cartSyncRef.current;
    api
      .getCart()
      .then((cart) => {
        if (syncId !== cartSyncRef.current) return;
        setCartCount(countCartUnits(cart));
      })
      .catch(() => {
        /* keep badge */
      });
  }, [user, authLoading]);

  function showProducts(ids: ProductId[] | null) {
    setFilter(ids);
    requestAnimationFrame(() => scrollToId('products'));
  }

  async function refreshCartCount() {
    const syncId = ++cartSyncRef.current;
    try {
      const cart = await api.getCart();
      if (syncId !== cartSyncRef.current) return;
      setCartCount(countCartUnits(cart));
    } catch {
      /* leave as-is */
    }
  }

  async function addFeatured(id: ProductId) {
    const featured = productById(id);
    const match = findLiveMatch(liveProducts, featured.name) || findLiveMatch(liveProducts, id);

    if (!match) {
      toast('Opening shop to find this item');
      router.push(shopHref(featured.name));
      return;
    }

    if (!user) {
      toast.error('Please log in to add items to cart');
      window.location.href = `/login?next=/shop/${match.id}`;
      return;
    }

    if ((match.stock_count ?? 1) < 1) {
      toast.error('Out of stock');
      return;
    }

    setAddingId(id);
    try {
      const cart = await api.getCart().catch(() => ({ items: [] as Array<{ product_id?: string; quantity?: number }> }));
      const existing = (cart.items || []).find((i) => i.product_id === match.id);
      const qty = (existing?.quantity || 0) + 1;

      cartSyncRef.current += 1;
      const syncId = cartSyncRef.current;
      setCartCount((c) => c + 1);

      const next = (await api.upsertCart(match.id, qty)) as {
        items?: Array<{ quantity?: number }>;
      };

      if (syncId !== cartSyncRef.current) return;

      const fromResponse = countCartUnits(next);
      if (fromResponse > 0) setCartCount(fromResponse);
      else await refreshCartCount();

      toast.success('Added to cart');
    } catch (e: unknown) {
      await refreshCartCount();
      const detail =
        typeof e === 'object' && e && 'response' in e
          ? (e as { response?: { data?: { detail?: string } } }).response?.data?.detail
          : undefined;
      toast.error(detail || 'Could not add to cart');
    } finally {
      setAddingId(null);
    }
  }

  function openFeatured(id: ProductId) {
    const featured = productById(id);
    const match = findLiveMatch(liveProducts, featured.name) || findLiveMatch(liveProducts, id);
    if (match) {
      router.push(`/shop/${match.id}`);
      return;
    }
    router.push(shopHref(featured.name));
  }

  function onSubscribe(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setJoined(true);
  }

  return (
    <div className="min-h-screen bg-[#f6f1e8] text-[#1c2434]">
      <PublicHeader variant="store" cartCount={cartCount} />

      <section className="page-container grid items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <div>
          <h1 className="max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Everyday essentials that bring a smile home.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#5c6570] sm:text-lg">
            Handloom cotton, spices, pickles, foods, and home products. Quality-checked and ready for your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="inline-flex h-12 items-center rounded-full bg-[#1c2434] px-6 text-sm font-semibold text-white hover:bg-[#121820]"
            >
              Shop all products
            </Link>
            <a
              href="#story"
              className="inline-flex h-12 items-center rounded-full border border-[#1c2434] px-6 text-sm font-semibold text-[#1c2434] hover:bg-white"
            >
              Our story
            </a>
          </div>
          <p className="mt-6 text-sm text-[#6d7580]">Quality checked · 7-day return · Delivery · Pan-India</p>
        </div>
        <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
          <ProductArt id="saree" className="w-full drop-shadow-sm" />
          <ProductArt id="pickle" className="mb-8 w-full drop-shadow-sm sm:mb-14" />
          <ProductArt id="agarbatti" className="w-full drop-shadow-sm" />
        </div>
      </section>

      <section className="page-container py-10 sm:py-14">
        <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#1c2434] sm:text-4xl">
          Shop by category
        </h2>
        <div className="mt-8 flex gap-5 overflow-x-auto pb-2 sm:mt-10 sm:justify-between sm:gap-3 sm:overflow-visible lg:gap-6 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {shopCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => {
                if (category.productIds.length) showProducts(category.productIds);
                else router.push(shopHref(category.shopQuery));
              }}
              className="group flex w-[6.25rem] shrink-0 flex-col items-center text-center sm:w-auto sm:max-w-[8.5rem] sm:flex-1"
            >
              <span className="mx-auto block aspect-square w-full max-w-[8.5rem] overflow-hidden rounded-full transition group-hover:scale-[1.03]">
                <ProductArt id={category.art} className="h-full w-full rounded-full" />
              </span>
              <span className="mt-3 text-sm font-bold leading-snug text-[#1c2434]">{category.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="bestsellers" className="page-container scroll-mt-28 py-8 sm:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Best sellers</h2>
            <p className="mt-2 text-[#5c6570]">The products families reorder most often.</p>
          </div>
          <Link href="/shop" className="hidden text-sm font-semibold text-[#1c2434] underline-offset-2 hover:underline sm:inline">
            Shop all
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellerIds.map((id) => {
            const product = productById(id);
            return (
              <article key={id} className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-[#efe8dc]">
                <button type="button" onClick={() => openFeatured(id)} className="block w-full text-left">
                  <ProductArt id={product.id} className="w-full rounded-2xl" />
                </button>
                <div className="px-2 pb-2 pt-4">
                  <button type="button" onClick={() => openFeatured(id)} className="text-left">
                    <h3 className="font-display text-lg font-bold hover:opacity-80">{product.name}</h3>
                  </button>
                  <p className="mt-1 text-sm text-[#6d7580]">{product.detail}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[#6d7580]">In shop</p>
                    <button
                      type="button"
                      disabled={addingId === id}
                      onClick={() => addFeatured(id)}
                      className="inline-flex h-9 items-center rounded-full bg-[#1c2434] px-4 text-sm font-semibold text-white hover:bg-[#121820] disabled:opacity-60"
                    >
                      {addingId === id ? 'Adding…' : 'Add'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section id="products" className="page-container scroll-mt-28 py-8 sm:py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Our products</h2>
            <p className="mt-2 max-w-xl text-[#5c6570]">
              Cotton, spices, pickles, atta, and home products. Tap Add to buy from the live shop when available.
            </p>
          </div>
          {filter ? (
            <button
              type="button"
              onClick={() => setFilter(null)}
              className="text-sm font-semibold text-[#1c2434] underline-offset-2 hover:underline"
            >
              Show all products
            </button>
          ) : (
            <Link href="/shop" className="text-sm font-semibold text-[#1c2434] underline-offset-2 hover:underline">
              Open full shop
            </Link>
          )}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {visible.map((product) => (
            <article
              id={`product-${product.id}`}
              key={product.id}
              className="scroll-mt-28 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-[#efe8dc]"
            >
              <button type="button" onClick={() => openFeatured(product.id)} className="block w-full text-left">
                <ProductArt id={product.id} className="w-full rounded-2xl" />
              </button>
              <div className="px-1 pb-1 pt-3">
                <p className="text-xs text-[#6d7580]">{product.category}</p>
                <button type="button" onClick={() => openFeatured(product.id)} className="text-left">
                  <h3 className="mt-0.5 font-display text-base font-bold hover:opacity-80">{product.name}</h3>
                </button>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#6d7580]">In shop</p>
                  <button
                    type="button"
                    disabled={addingId === product.id}
                    onClick={() => addFeatured(product.id)}
                    className="inline-flex h-8 items-center rounded-full bg-[#1c2434] px-3 text-xs font-semibold text-white hover:bg-[#121820] disabled:opacity-60"
                  >
                    {addingId === product.id ? '…' : 'Add'}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="offers" className="page-container scroll-mt-28 grid gap-4 py-8 sm:py-12 lg:grid-cols-2">
        <article className="flex min-h-[240px] flex-col justify-between rounded-3xl bg-[#1c2434] p-8 text-white">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">Kitchen starter combo</h2>
            <p className="mt-3 max-w-sm text-white/80">Atta, jeera, chilli and turmeric in one pack.</p>
          </div>
          <div className="mt-8 flex items-end justify-between gap-4">
            <button
              type="button"
              onClick={() => showProducts(['atta', 'jeera', 'chilli', 'turmeric'])}
              className="inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#1c2434]"
            >
              See the combo
            </button>
            <div className="flex -space-x-4">
              <ProductArt id="atta" className="h-20 w-20" />
              <ProductArt id="chilli" className="h-16 w-16" />
            </div>
          </div>
        </article>
        <article className="flex min-h-[240px] flex-col justify-between rounded-3xl bg-[#efe8dc] p-8 ring-1 ring-[#e6dfd4]">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#1c2434]">New handloom cotton sarees</h2>
            <p className="mt-3 max-w-sm text-[#5c6570]">Soft, breathable, made for the breeze.</p>
          </div>
          <div className="mt-8 flex items-end justify-between gap-4">
            <button
              type="button"
              onClick={() => openFeatured('saree')}
              className="inline-flex h-10 items-center rounded-full border border-[#1c2434] px-4 text-sm font-semibold text-[#1c2434]"
            >
              Explore
            </button>
            <ProductArt id="saree" className="h-24 w-24" />
          </div>
        </article>
      </section>

      <section id="story" className="page-container scroll-mt-28 grid items-center gap-10 py-8 sm:py-16 lg:grid-cols-2">
        <div className="flex aspect-[4/5] items-end justify-center overflow-hidden rounded-t-[999px] bg-[#efe8dc] sm:aspect-auto sm:h-[460px]">
          <ProductArt id="pickle" className="mb-8 w-48" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Why we started U.S.O.S</h2>
          <p className="mt-6 font-display text-2xl font-semibold leading-snug">
            “We wanted every family to find good products at fair prices, and to smile when the parcel arrives.”
          </p>
          <p className="mt-5 max-w-xl leading-relaxed text-[#5c6570]">
            U.S.O.S is a shop for goods families use every week. Cotton for the wardrobe, spices and atta for the
            kitchen, and home products for the rest of the house. We pack what we would keep at home, and send it
            across India.
          </p>
        </div>
      </section>

      <section className="page-container py-12 text-center sm:py-16">
        <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Get offers before anyone else</h2>
        <p className="mt-3 text-[#5c6570]">New products and festive offers, once a week.</p>
        {joined ? (
          <p className="mt-6 text-sm font-semibold">Thanks. We’ll write when there’s something new.</p>
        ) : (
          <form onSubmit={onSubscribe} className="mx-auto mt-6 flex max-w-md flex-col gap-2 sm:flex-row">
            <label className="sr-only" htmlFor="offer-email">
              Email address
            </label>
            <input
              id="offer-email"
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              className="h-12 flex-1 rounded-full border border-[#e6dfd4] bg-white px-5 text-sm text-[#1c2434] outline-none ring-[#1c2434] focus:ring-2"
            />
            <button
              type="submit"
              className="h-12 rounded-full bg-[#1c2434] px-6 text-sm font-semibold text-white hover:bg-[#121820]"
            >
              Subscribe
            </button>
          </form>
        )}
      </section>

      <PublicFooter variant="store" />
    </div>
  );
}
