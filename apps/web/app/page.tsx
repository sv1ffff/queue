import Link from 'next/link';

const services = [
  {
    name: 'General Dentistry',
    copy: 'Complete care for a healthy smile.',
    icon: <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />,
  },
  {
    name: 'Dental Implants',
    copy: 'Permanent solutions for missing teeth.',
    icon: (
      <>
        <path d="M12 3c-2.6 0-4 1.4-5.4 1.4S4.4 3.9 3.9 4.4C3 5.3 3.2 7.4 3.7 9.5c.6 2.5 1.2 4 1.9 5.2" />
        <path d="M12 9.5v11M9.5 20.5h5M9 13h6M9.5 16.5h5" />
      </>
    ),
  },
  {
    name: 'Cosmetic Dentistry',
    copy: 'Enhance your smile with confidence.',
    icon: (
      <>
        <path d="M12 4c-2.4 0-3.6 1.2-4.8 1.2S5.6 4.8 5.2 5.2C4.4 6 4.6 7.8 5 9.6c.5 2.3 1 3.6 1.6 4.6.6 1 .8 2.4 1.3 2.4.6 0 .8-1.3 1-2.9.2-1.1.6-1.8 1.3-1.8s1.1.7 1.3 1.8c.2 1.6.4 2.9 1 2.9.5 0 .7-1.4 1.3-2.4.6-1 1.1-2.3 1.6-4.6.4-1.8.6-3.6-.2-4.4-.4-.4-1.2-.4-2.4-.4C15.6 5.2 14.4 4 12 4Z" />
        <path d="M18.5 6.5l1.2-1.2M19.5 9.5h1.6M18.2 12.4l1.3.8" />
      </>
    ),
  },
  {
    name: 'Orthodontics',
    copy: 'Straighten your smile beautifully.',
    icon: (
      <>
        <path d="M4 10c2.5 2.2 5.2 3.3 8 3.3S17.5 12.2 20 10" />
        <rect x="5" y="10.6" width="3" height="3" rx="0.6" />
        <rect x="10.5" y="12" width="3" height="3" rx="0.6" />
        <rect x="16" y="10.6" width="3" height="3" rx="0.6" />
        <path d="M8 10.2V6.5h8v3.7" />
      </>
    ),
  },
];

const gallery = [
  { src: '/photos/reception.jpg', alt: 'Reception lounge', label: 'Reception' },
  { src: '/photos/suite.jpg', alt: 'Treatment suite', label: 'Treatment suite' },
  { src: '/photos/detail.jpg', alt: 'Instruments', label: 'Instruments' },
  { src: '/photos/smile.jpg', alt: 'A finished smile', label: 'Results' },
];

export default function HomePage() {
  return (
    <main>
      <section className="relative overflow-hidden bg-[#1f2a20] text-[#f2ede4]">
        <header className="relative z-20 mx-auto flex max-w-[1240px] items-center justify-between px-6 py-6">
          <Link href="/" className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
              <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />
            </svg>
            <span className="leading-none">
              <span className="block text-[1.05rem] tracking-[0.32em]">PURESMILE</span>
              <span className="mt-1 block text-[0.52rem] tracking-[0.42em] text-[#cdc3b1]">DENTAL CLINIC</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-10 text-[0.6rem] tracking-[0.28em] text-[#ded4c2] md:flex">
            <Link href="/" className="text-white">HOME</Link>
            <a href="#about" className="hover:text-white">ABOUT</a>
            <a href="#services" className="hover:text-white">SERVICES</a>
            <a href="#gallery" className="hover:text-white">GALLERY</a>
            <a href="#visit" className="hover:text-white">CONTACT</a>
          </nav>

          <Link href="/book" className="hidden border border-[#b08d57] px-6 py-3 text-[0.58rem] tracking-[0.26em] text-[#f2ede4] transition hover:bg-[#b08d57] hover:text-[#161f18] sm:block">
            BOOK APPOINTMENT
          </Link>
        </header>

        <div className="relative">
          <div className="absolute inset-y-0 right-0 hidden w-[50%] md:block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/hero.jpg" alt="Puresmile treatment room" className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-y-0 left-0 w-40 bg-gradient-to-r from-[#1f2a20] via-[#1f2a20]/60 to-transparent" />
          </div>

          <div className="relative mx-auto max-w-[1240px] px-6 pb-20 pt-6 md:pb-32 md:pt-14">
            <div className="md:max-w-[46%]">
              <h1 className="display text-[3.4rem] leading-[0.94] tracking-[-0.02em] sm:text-[4.4rem] md:text-[5.2rem]">
                Smiles
                <br />
                That Last
                <br />a Lifetime
              </h1>
              <p className="mt-8 max-w-[24rem] text-[0.95rem] leading-[1.9] text-[#c9bfae]">
                Advanced dental care with a gentle touch
                <br className="hidden sm:block" /> for a healthier, brighter smile.
              </p>
              <Link href="/book" className="btn-primary mt-9">
                Book appointment <span aria-hidden>→</span>
              </Link>
              <div className="mt-16 flex items-center gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#cdc3b1]/40">
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.2">
                    <path d="M12 5v14M6 13l6 6 6-6" />
                  </svg>
                </span>
                <span className="text-[0.58rem] tracking-[0.3em] text-[#cdc3b1]">SCROLL TO EXPLORE</span>
              </div>
            </div>
          </div>

          <div className="relative h-[320px] w-full overflow-hidden md:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/photos/hero.jpg" alt="Puresmile treatment room" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section id="services" className="bg-[#f2ede4] px-6 py-24">
        <div className="mx-auto max-w-[1240px]">
          <p className="eyebrow text-center text-[#8d7250]">Premium care</p>
          <h2 className="display mt-4 text-center text-[2.7rem] text-[#1f2a20] md:text-[3.4rem]">Our Dental Services</h2>

          <div className="mt-16 grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div key={service.name} className="flex flex-col items-center px-2 text-center">
                <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full border border-[#1f2a20]/20">
                  <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#1f2a20" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                    {service.icon}
                  </svg>
                </span>
                <h3 className="mt-6 font-serif text-[1.3rem] text-[#1f2a20]">{service.name}</h3>
                <p className="mt-3 max-w-[15rem] text-[0.82rem] leading-[1.85] text-[#5a5a52]">{service.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="gallery" className="bg-[#1f2a20] px-6 py-24 text-[#f2ede4]">
        <div className="mx-auto max-w-[1240px]">
          <p className="eyebrow text-center text-[#b08d57]">Smile transformations</p>
          <h2 className="display mt-4 text-center text-[2.7rem] md:text-[3.4rem]">Real Smiles. Real Results.</h2>

          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((item) => (
              <figure key={item.src} className="relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.src} alt={item.alt} className="aspect-[4/3] w-full object-cover" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#101710]/85 to-transparent" />
                <figcaption className="absolute bottom-4 left-5 text-[0.55rem] tracking-[0.28em] text-white/85">
                  {item.label.toUpperCase()}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="visit" className="relative overflow-hidden px-6 py-28 text-[#f2ede4]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/reception.jpg" alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-[#161f18]/72" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-[62%] bg-gradient-to-r from-[#161f18] via-[#161f18]/80 to-transparent" />
        <div className="relative mx-auto max-w-[1240px]">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#f2ede4]/25">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1">
              <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />
            </svg>
          </span>
          <h2 className="display mt-8 max-w-[34rem] text-[2.9rem] leading-[1.02] md:text-[3.9rem]">
            Your Smile,
            <br />
            Our Passion.
          </h2>
          <p className="mt-7 max-w-[30rem] text-[0.92rem] leading-[1.9] text-[#c9bfae]">
            Experience personalized dental care in a calm and comfortable environment. Book online in under a minute and
            follow the live clinic queue from your phone.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/book" className="btn-primary">
              Book appointment <span aria-hidden>→</span>
            </Link>
            <Link href="/reception" className="btn-ghost">Reception dashboard</Link>
          </div>
        </div>
      </section>

      <section id="about" className="bg-[#f2ede4] px-6 py-16">
        <div className="mx-auto grid max-w-[1240px] gap-10 md:grid-cols-3">
          <div>
            <p className="eyebrow text-[#8d7250]">The clinic</p>
            <p className="mt-4 font-serif text-[1.5rem] leading-[1.5] text-[#1f2a20]">
              A calm, modern practice in the heart of Damietta, open Saturday to Thursday.
            </p>
          </div>
          <div className="text-[0.85rem] leading-[1.9] text-[#5a5a52]">
            <p>
              Four dentists, five treatments, and a front desk that always knows what is happening next. Every
              appointment on this site is a real booking in the clinic&apos;s schedule.
            </p>
          </div>
          <div className="text-[0.85rem] leading-[1.9] text-[#5a5a52]">
            <p className="font-medium text-[#1f2a20]">27 El Geish Street, Damietta</p>
            <p>+20 57 000 0000</p>
            <p>Sat – Thu, 10:00 – 19:00</p>
          </div>
        </div>
      </section>

      <footer className="bg-[#161f18] px-6 py-8 text-[#a9a294]">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-3 text-[0.58rem] tracking-[0.24em] sm:flex-row">
          <span>PURESMILE DENTAL CLINIC</span>
          <span>© {new Date().getFullYear()} · DAMIETTA, EGYPT</span>
        </div>
      </footer>
    </main>
  );
}
