'use client';

import { FormEvent, useState } from 'react';
import { ProductArt } from '@/components/landing/ProductArt';
import { bestSellerIds, productById, shopCategories, storeProducts, type ProductId } from '@/components/landing/catalog';
import { PublicFooter, PublicHeader } from '@/components/layout/PublicShell';

function scrollToId(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function LandingPage() {
  const [filter, setFilter] = useState<ProductId[] | null>(null);
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const visible = filter ? storeProducts.filter((item) => filter.includes(item.id)) : storeProducts;

  function showProducts(ids: ProductId[] | null) {
    setFilter(ids);
    requestAnimationFrame(() => scrollToId('products'));
  }

  function focusProduct(id: ProductId) {
    setFilter(null);
    requestAnimationFrame(() => {
      document.getElementById(`product-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function onSubscribe(event: FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    setJoined(true);
  }

  return (
    <div className="min-h-screen bg-[#f6f1e8] text-[#1c2434]">
      <PublicHeader variant="store" />

      <section className="page-container grid items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <div>
          <h1 className="max-w-xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            Everyday essentials that bring a smile home.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-[#5c6570] sm:text-lg">
            Handloom cotton, spices, pickles, foods, and home products. Quality-checked and ready for your door.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => showProducts(null)}
              className="inline-flex h-12 items-center rounded-full bg-[#1c2434] px-6 text-sm font-semibold text-white hover:bg-[#121820]"
            >
              Shop all products
            </button>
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

      <section className="page-container py-8 sm:py-12">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Shop by category</h2>
            <p className="mt-2 text-[#5c6570]">From the kitchen to the puja room.</p>
          </div>
          <button
            type="button"
            onClick={() => showProducts(null)}
            className="hidden h-10 shrink-0 items-center rounded-full border border-[#d9d1c5] bg-white px-4 text-sm font-semibold sm:inline-flex"
          >
            View all
          </button>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shopCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => showProducts(category.productIds)}
              className="rounded-3xl bg-white p-3 text-left shadow-sm ring-1 ring-[#efe8dc] transition hover:-translate-y-0.5"
            >
              <ProductArt id={category.art} className="w-full rounded-2xl" />
              <span className="mt-3 block px-1 text-sm font-semibold leading-snug">{category.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="bestsellers" className="page-container scroll-mt-28 py-8 sm:py-12">
        <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Best sellers</h2>
        <p className="mt-2 text-[#5c6570]">The products families reorder most often.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {bestSellerIds.map((id) => {
            const product = productById(id);
            return (
              <article key={id} className="rounded-3xl bg-white p-3 shadow-sm ring-1 ring-[#efe8dc]">
                <ProductArt id={product.id} className="w-full rounded-2xl" />
                <div className="px-2 pb-2 pt-4">
                  <h3 className="font-display text-lg font-bold">{product.name}</h3>
                  <p className="mt-1 text-sm text-[#6d7580]">{product.detail}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-[#6d7580]">₹ —</p>
                    <button
                      type="button"
                      onClick={() => focusProduct(product.id)}
                      className="inline-flex h-9 items-center rounded-full bg-[#2f5bd3] px-4 text-sm font-semibold text-white hover:bg-[#244ab0]"
                    >
                      Add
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
              Cotton, spices, pickles, atta, and home products. Prices will be added as each item is packed.
            </p>
          </div>
          {filter ? (
            <button
              type="button"
              onClick={() => setFilter(null)}
              className="text-sm font-semibold text-[#2f5bd3] hover:underline"
            >
              Show all products
            </button>
          ) : null}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {visible.map((product) => (
            <article
              id={`product-${product.id}`}
              key={product.id}
              className="scroll-mt-28 rounded-3xl bg-white p-3 shadow-sm ring-1 ring-[#efe8dc]"
            >
              <ProductArt id={product.id} className="w-full rounded-2xl" />
              <div className="px-1 pb-1 pt-3">
                <p className="text-xs text-[#6d7580]">{product.category}</p>
                <h3 className="mt-0.5 font-display text-base font-bold">{product.name}</h3>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#6d7580]">₹ —</p>
                  <button
                    type="button"
                    onClick={() => focusProduct(product.id)}
                    className="inline-flex h-8 items-center rounded-full bg-[#2f5bd3] px-3 text-xs font-semibold text-white hover:bg-[#244ab0]"
                  >
                    Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="offers" className="page-container scroll-mt-28 grid gap-4 py-8 sm:py-12 lg:grid-cols-2">
        <article className="flex min-h-[240px] flex-col justify-between rounded-3xl bg-[#243f86] p-8 text-white">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">Kitchen starter combo</h2>
            <p className="mt-3 max-w-sm text-white/80">Atta, jeera, chilli and turmeric in one pack.</p>
          </div>
          <div className="mt-8 flex items-end justify-between gap-4">
            <button
              type="button"
              onClick={() => showProducts(['atta', 'jeera', 'chilli', 'turmeric'])}
              className="inline-flex h-10 items-center rounded-full bg-white px-4 text-sm font-semibold text-[#243f86]"
            >
              See the combo
            </button>
            <div className="flex -space-x-4">
              <ProductArt id="atta" className="h-20 w-20" />
              <ProductArt id="chilli" className="h-16 w-16" />
            </div>
          </div>
        </article>
        <article className="flex min-h-[240px] flex-col justify-between rounded-3xl bg-[#f3e7d4] p-8">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight">New handloom cotton sarees</h2>
            <p className="mt-3 max-w-sm text-[#5c6570]">Soft, breathable, made for the breeze.</p>
          </div>
          <div className="mt-8 flex items-end justify-between gap-4">
            <button
              type="button"
              onClick={() => focusProduct('saree')}
              className="inline-flex h-10 items-center rounded-full border border-[#1c2434] px-4 text-sm font-semibold"
            >
              Explore
            </button>
            <ProductArt id="saree" className="h-24 w-24" />
          </div>
        </article>
      </section>

      <section id="story" className="page-container scroll-mt-28 grid items-center gap-10 py-8 sm:py-16 lg:grid-cols-2">
        <div className="flex aspect-[4/5] items-end justify-center overflow-hidden rounded-t-[999px] bg-[#f3e7d4] sm:aspect-auto sm:h-[460px]">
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
              className="h-12 flex-1 rounded-full border border-[#e0d8cc] bg-white px-5 text-sm outline-none ring-[#2f5bd3] focus:ring-2"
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
