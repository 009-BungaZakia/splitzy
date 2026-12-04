
import Link from "next/link";

export default function Home() {
  const people = [
    { name: "Bunga", amount: "Rp57.500", color: "bg-purple-400" },
    { name: "Alya", amount: "Rp34.500", color: "bg-pink-400" },
    { name: "Naufal", amount: "Rp23.000", color: "bg-blue-400" },
  ];

  const features = [
    {
      title: "Scan your receipt",
      description:
        "Upload a receipt and let OCR read your items automatically.",
    },
    {
      title: "Fair bill splitting",
      description:
        "Assign items to friends and calculate everyone's share.",
    },
    {
      title: "Automatic calculation",
      description:
        "Tax, service charges, and discounts are calculated automatically.",
    },
  ];

  const steps = [
    {
      number: "01",
      title: "Add your receipt",
      description: "Scan your receipt or enter items manually.",
    },
    {
      number: "02",
      title: "Add your friends",
      description:
        "Assign each item to the people who ordered it.",
    },
    {
      number: "03",
      title: "Split & share",
      description:
        "Get everyone's total and share the results.",
    },
  ];

  return (
    <main className="min-h-screen bg-[#FAF9FF] text-[#29243D]">
      {/* Navbar */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link
          href="/"
          className="text-2xl font-bold tracking-tight text-[#7561D8]"
        >
          splitzy.
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium md:flex">
          <a href="#features" className="transition hover:text-[#7561D8]">
            Features
          </a>
          <a
            href="#how-it-works"
            className="transition hover:text-[#7561D8]"
          >
            How it works
          </a>
        </div>

        <Link
          href="/create"
          className="rounded-full bg-[#7561D8] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#604CC3]"
        >
          Get Started
        </Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
        <div>
          <span className="rounded-full bg-[#EDE9FF] px-4 py-2 text-sm font-medium text-[#7561D8]">
            Splitting bills made simple
          </span>

          <h2 className="mt-8 text-5xl font-bold leading-tight tracking-tight md:text-6xl">
            Split bills,
            <br />
            not friendships.
          </h2>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-gray-500">
            No more awkward calculations after eating out.
            Split your bills fairly, easily, and instantly
            with Splitzy.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href="/create"
              className="rounded-full bg-[#7561D8] px-8 py-4 font-semibold text-white shadow-lg shadow-purple-200 transition hover:-translate-y-1 hover:bg-[#604CC3]"
            >
              Start splitting →
            </Link>

            <a
              href="#how-it-works"
              className="rounded-full border border-gray-200 bg-white px-8 py-4 font-semibold transition hover:bg-gray-50"
            >
              How it works
            </a>
          </div>

          <p className="mt-6 text-sm text-gray-400">
            Free to use · No registration required
          </p>
        </div>

        {/* Bill Preview */}
        <div className="rounded-3xl border border-purple-100 bg-white p-8 shadow-xl shadow-purple-100/50">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">
                Your split summary
              </p>
              <h3 className="mt-1 text-xl font-bold">
                Dinner with friends
              </h3>
            </div>

            <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-600">
              Balanced
            </span>
          </div>

          <div className="my-8 space-y-5">
            {people.map((person) => (
              <div
                key={person.name}
                className="flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`h-3 w-3 rounded-full ${person.color}`}
                  />
                  <span className="font-medium">
                    {person.name}
                  </span>
                </div>

                <span className="font-semibold">
                  {person.amount}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed pt-5">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span>Rp100.000</span>
            </div>

            <div className="mt-3 flex justify-between text-sm text-gray-500">
              <span>Tax & service</span>
              <span>Rp15.000</span>
            </div>

            <div className="mt-5 flex justify-between text-lg font-bold">
              <span>Total bill</span>
              <span className="text-[#7561D8]">
                Rp115.000
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="font-semibold text-[#7561D8]">
              FEATURES
            </p>

            <h2 className="mt-3 text-3xl font-bold md:text-4xl">
              Everything you need to split
            </h2>

            <p className="mt-4 text-gray-500">
              Simple tools for stress-free bill splitting.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="rounded-3xl border border-gray-100 bg-[#FAF9FF] p-8 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <h3 className="text-xl font-bold">
                  {feature.title}
                </h3>

                <p className="mt-3 leading-relaxed text-gray-500">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-6 py-24">
        <div className="mx-auto max-w-7xl text-center">
          <p className="font-semibold text-[#7561D8]">
            HOW IT WORKS
          </p>

          <h2 className="mt-3 text-3xl font-bold">
            Three steps. One happy group.
          </h2>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number}>
                <p className="text-5xl font-bold text-[#D8D0FF]">
                  {step.number}
                </p>

                <h3 className="mt-5 text-xl font-bold">
                  {step.title}
                </h3>

                <p className="mt-3 text-gray-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-purple-100 bg-white px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 sm:flex-row">
          <Link
            href="/"
            className="text-xl font-bold text-[#7561D8]"
          >
            splitzy.
          </Link>

          <p className="text-sm text-gray-400">
            © 2026 Splitzy. Split bills, not friendships.
          </p>
        </div>
      </footer>
    </main>
  );
}
