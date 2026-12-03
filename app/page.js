import FlowField from "@/components/FlowField";
import PublicationItem from "@/components/PublicationItem";
import { getRecentPublications } from "@/lib/getRecentPublications";
import Link from "next/link";

const researchAreas = [
  {
    title: "High-Order CFD",
    slug: "high-order-cfd",
    desc: "Development of high-order accurate numerical schemes for compressible and incompressible flows.",
  },
  {
    title: "Turbulence & Vortex Dynamics",
    slug: "turbulence",
    desc: "DNS and analysis of vortex breakdown, helicity transport, and multi-scale turbulence structures.",
  },
  {
    title: "Immersed Boundary Methods",
    slug: "immersed-boundary",
    desc: "Cartesian-grid solvers for complex and moving geometries using sharp-interface techniques.",
  },
  {
    title: "Multiphase & Multiphysics Flows",
    slug: "multiphase",
    desc: "Coupled transport phenomena involving heat, mass transfer, and interfacial interactions.",
  },
];

const news = [
  {
    date: "Apr 2026",
    text: "ANRF-PMECRG early career grant awarded for GPU-accelerated DNS of salt-finger convection (₹60 Lakhs, 2026–2029).",
    tag: "Award",
  },
  {
    date: "May 2025",
    text: "Complex Flow Physics Lab established at the École Centrale School of Engineering, Mahindra University.",
    tag: "Lab",
  },
  {
    date: "Oct 2025",
    text: "Investigation of Wake–Blade Interaction and Aeroelastic Response in a Linear Cascade",
    tag: "Award",
  },
  {
    date: "Ongoing",
    text: "PhD and research intern positions available in turbulence, immersed boundary methods, and high-order CFD.",
    tag: "Positions",
    link: "/opportunities",
  },
];

export default function Home() {
  const publications = getRecentPublications();

  return (
    <>
      {/* HERO */}
      <section className="relative w-full h-screen flex items-center justify-center text-center overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <FlowField />
        </div>

        <div className="absolute inset-0 bg-black/40 -z-10" />

        <div className="z-10 px-6">
          <h1 className="text-8xl font-semibold mb-6 text-white">
            Complex Flow Physics Lab
          </h1>
          <p className="text-4xl text-gray-200 max-w-3xl mx-auto">
            High-fidelity simulation of complex fluid systems
          </p>
        </div>
      </section>

      {/* ANRF GRANT CALLOUT */}
      <div className="bg-amber-50 border-y border-amber-200 py-4 px-10">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center gap-3">
          <span className="text-amber-600 text-lg">🏆</span>
          <p className="text-amber-900 text-sm font-medium flex-1">
            <strong>ANRF-PMECRG 2026</strong> — GPU-Accelerated Machine-Learning Framework for DNS of Salt-Finger Convection (₹60 Lakhs, 2026–2029)
          </p>
          <a href="/funding" className="text-sm text-amber-700 underline hover:text-amber-900 whitespace-nowrap font-medium">
            View Funding →
          </a>
        </div>
      </div>

      {/* ABOUT */}
      <section className="max-w-6xl mx-auto px-10 py-20">
        <h2 className="text-4xl font-semibold mb-6">About the Lab</h2>
        <p className="text-gray-700 leading-relaxed text-2xl">
          The Complex Flow Physics Lab (CFPL) focuses on high-fidelity numerical
          simulations of complex fluid systems, with emphasis on turbulence,
          multiphysics interactions, and high-performance computing.
        </p>
      </section>

      {/* NEWS */}
      <section className="py-20 px-10 border-t border-gray-100 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-semibold mb-10">News &amp; Updates</h2>
          <div className="space-y-4">
            {news.map((item, i) => (
              <div key={i} className="relative bg-white border border-gray-100 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden" style={{paddingLeft: "2rem"}}>
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#B87333]" />
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      item.tag === "Award"
                        ? "bg-amber-100 text-amber-700"
                        : item.tag === "Lab"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {item.tag}
                  </span>
                  <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    {item.date}
                  </span>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed">
                  {item.text}
                  {item.link && (
                    <>
                      {" "}
                      <Link href={item.link} className="text-[#B87333] hover:underline font-medium">
                        Apply →
                      </Link>
                    </>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RESEARCH */}
      <section className="max-w-6xl mx-auto px-10 py-20">
        <h2 className="text-3xl font-semibold mb-10">Research</h2>

        <div className="grid md:grid-cols-2 gap-8">
          {researchAreas.map((r) => (
            <Link key={r.slug} href={`/research/${r.slug}`}>
              <div className="bg-white border border-[#B87333]/30 rounded-2xl p-6 shadow-md hover:shadow-xl hover:-translate-y-1 transition duration-300 h-full cursor-pointer">
                <h3 className="text-xl font-semibold mb-3">{r.title}</h3>
                <p className="text-gray-600 text-sm">{r.desc}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/research"
            className="inline-block px-8 py-3 rounded-lg border border-[#B87333] text-[#B87333] hover:bg-[#B87333] hover:text-white transition duration-300 font-medium tracking-wide"
          >
            Learn More →
          </Link>
        </div>
      </section>

      {/* RECENT PUBLICATIONS */}
      <section className="bg-gray-50 py-20 px-10 border-t border-gray-100">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-semibold mb-10">
            Recent Publications
          </h2>

          <div className="space-y-6">
            {publications.map((pub, index) => (
              <PublicationItem key={index} {...pub} />
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/publications"
              className="inline-block px-8 py-3 rounded-lg border border-[#B87333] text-[#B87333] hover:bg-[#B87333] hover:text-white transition duration-300 font-medium tracking-wide"
            >
              View All Publications →
            </Link>
          </div>
        </div>
      </section>

      {/* RECRUITMENT */}
      <section className="bg-white py-20 px-10">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl font-semibold mb-6">Join the Lab</h2>

          <p className="text-gray-700 mb-6">
            We are actively looking for motivated postdoctoral fellows, PhD students, and research
            interns interested in computational fluid dynamics, turbulence,
            and high-performance computing.
          </p>

          <ul className="list-disc ml-6 text-gray-700 space-y-2">
            <li>Strong background in fluid mechanics</li>
            <li>Experience with programming (Fortran/C++/Python)</li>
            <li>Interest in HPC / GPU computing</li>
          </ul>

          <div className="mt-8">
            <Link
              href="/opportunities"
              className="inline-block px-8 py-3 rounded-lg border border-[#B87333] text-[#B87333] hover:bg-[#B87333] hover:text-white transition duration-300 font-medium tracking-wide"
            >
              Opportunities →
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
