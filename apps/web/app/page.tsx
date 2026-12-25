import Link from 'next/link';

const services = [
  {
    name: 'General Dentistry',
    copy: 'Complete care for a healthy smile.',
    icon: (
      <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />
    ),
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
  { title: 'Reception', tone: 'from-[#1f3a2e] to-[#2d4c3b]' },
  { title: 'Consultation room', tone: 'from-[#3c5a48] to-[#22392c]' },
  { title: 'Treatment suite', tone: 'from-[#8a6a3b] to-[#5d4726]' },
  { title: 'After care', tone: 'from-[#e9dfcd] to-[#cfc0a5]' },
];

export default function HomePage() {
  return (
    <main>
      <section className="relative overflow-hidden bg-[#14251d] text-[#f6f1e8]">
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_78%_18%,rgba(169,134,91,0.34),transparent_58%),radial-gradient(80%_70%_at_12%_88%,rgba(60,90,72,0.5),transparent_60%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#f6f1e8_1px,transparent_1px),linear-gradient(to_bottom,#f6f1e8_1px,transparent_1px)] [background-size:96px_96px]" />

        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-7">
          <Link href="/" className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.1">
              <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />
            </svg>
            <span className="leading-tight">
              <span className="block text-[0.95rem] tracking-[0.34em]">PURESMILE</span>
              <span className="block text-[0.55rem] tracking-[0.36em] text-[#c9bca6]">DENTAL CLINIC</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-9 text-[0.62rem] tracking-[0.24em] text-[#d8cdb9] md:flex">
            <a href="#services" className="hover:text-white">SERVICES</a>
            <a href="#gallery" className="hover:text-white">GALLERY</a>
            <a href="#visit" className="hover:text-white">VISIT</a>
            <Link href="/reception" className="hover:text-white">RECEPTION</Link>
          </nav>

          <Link href="/book" className="btn-ghost">BOOK APPOINTMENT</Link>
        </header>

        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 pb-24 pt-16 md:grid-cols-[1.05fr_0.95fr] md:pt-24">
          <div>
            <h1 className="display text-[3.4rem] leading-[0.92] sm:text-[4.4rem] md:text-[5rem]">
              Smiles
              <br />
              That Last
              <br />a Lifetime
            </h1>
            <p className="mt-7 max-w-md text-[0.98rem] leading-relaxed text-[#d8cdb9]">
              Advanced dental care with a gentle touch for a healthier, brighter smile.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link href="/book" className="btn-primary">
                Book appointment
                <span aria-hidden>→</span>
              </Link>
              <a href="#services" className="text-[0.68rem] tracking-[0.24em] text-[#c9bca6] hover:text-white">
                SCROLL TO EXPLORE
              </a>
            </div>
          </div>

          <div className="relative hidden md:block">
            <div className="absolute inset-0 rounded-[2px] bg-[linear-gradient(150deg,#e9dfcd_0%,#cfc0a5_38%,#8a6a3b_100%)] opacity-90" />
            <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_30%_25%,rgba(255,255,255,0.35),transparent_60%)]" />
            <svg viewBox="0 0 320 420" className="relative h-full w-full" fill="none" stroke="#f6f1e8" strokeWidth="1.2" opacity="0.85">
              <path d="M90 300c0-38 30-68 68-68s68 30 68 68v92H90v-92Z" opacity="0.5" />
              <path d="M128 232c0-20 13-36 30-36s30 16 30 36" opacity="0.6" />
              <circle cx="158" cy="150" r="44" opacity="0.5" />
              <path d="M136 150c8 10 14 14 22 14s14-4 22-14" opacity="0.7" />
            </svg>
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-[0.6rem] tracking-[0.28em] text-[#f6f1e8]/80">
              <span>EST. 2009</span>
              <span>DAMIETTA</span>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="bg-[#f6f1e8] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow text-center text-[#8a6a3b]">Premium care</p>
          <h2 className="display mt-3 text-center text-[2.6rem] text-[#14251d] md:text-[3.1rem]">Our Dental Services</h2>

          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div key={service.name} className="flex flex-col items-center text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#1f3a2e]/20">
                  <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="#1f3a2e" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">
                    {service.icon}
                  </svg>
                </span>
                <h3 className="mt-5 font-serif text-[1.35rem] text-[#14251d]">{service.name}</h3>
                <p className="mt-2 max-w-[15rem] text-[0.85rem] leading-relaxed text-[#4b4a45]">{service.copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="gallery" className="bg-[#14251d] px-6 py-20 text-[#f6f1e8]">
        <div className="mx-auto max-w-6xl">
          <p className="eyebrow text-center text-[#a9865b]">Smile transformations</p>
          <h2 className="display mt-3 text-center text-[2.6rem] md:text-[3.1rem]">Real Smiles. Real Results.</h2>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {gallery.map((item) => (
              <figure key={item.title} className="group relative overflow-hidden">
                <div className={`aspect-[3/4] w-full bg-gradient-to-br ${item.tone}`} />
                <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_20%,rgba(255,255,255,0.18),transparent_65%)]" />
                <figcaption className="absolute bottom-3 left-4 text-[0.58rem] tracking-[0.26em] text-white/75">
                  {item.title.toUpperCase()}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="visit" className="relative overflow-hidden bg-[#22392c] px-6 py-24 text-[#f6f1e8]">
        <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_85%_20%,rgba(60,90,72,0.9),transparent_60%),radial-gradient(70%_70%_at_10%_90%,rgba(20,37,29,0.95),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl">
          <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#f6f1e8]/30">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.1">
              <path d="M12 3c-3 0-4.5 1.6-6 1.6S3.6 4 3 4.6C2 5.6 2.2 8 2.8 10.4c.7 2.9 1.4 4.6 2.2 6 .7 1.2 1 3 1.6 3 .8 0 1-1.6 1.3-3.6.2-1.4.7-2.2 1.6-2.2s1.4.8 1.6 2.2c.3 2 .5 3.6 1.3 3.6.6 0 .9-1.8 1.6-3 .8-1.4 1.5-3.1 2.2-6 .6-2.4.8-4.8-.2-5.8-.6-.6-1.4-.6-2.9-.6C15 4.6 15 3 12 3Z" />
            </svg>
          </span>
          <h2 className="display mt-7 max-w-xl text-[2.7rem] leading-[0.98] md:text-[3.6rem]">
            Your Smile,
            <br />
            Our Passion.
          </h2>
          <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-[#d8cdb9]">
            Experience personalized dental care in a calm and comfortable environment. Same-day appointments and a live
            queue you can follow from your phone.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link href="/book" className="btn-primary">
              Book appointment <span aria-hidden>→</span>
            </Link>
            <Link href="/reception" className="btn-ghost">Reception dashboard</Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#f6f1e8] px-6 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-[0.7rem] tracking-[0.18em] text-[#4b4a45] sm:flex-row">
          <span>PURESMILE DENTAL CLINIC</span>
          <span>27 EL GEISH STREET, DAMIETTA · +20 57 000 0000</span>
          <span>SAT–THU 10:00 – 19:00</span>
        </div>
      </footer>
    </main>
  );
}
