import Image from "next/image";

export const metadata = {
  title: "People | Complex Flow Physics Lab",
  description: "Meet the team at the Complex Flow Physics Lab — faculty and students at Mahindra University.",
};

const gradStudents = [
  {
    name: "Akshay Deswal",
    degree: "M.Tech",
    duration: "Fall 2025 – Spring 2027",
  },
  {
    name: "P Sai Surya Krishna Teja",
    degree: "M.Tech",
    duration: "Fall 2025 – Spring 2027",
  },
];

export default function People() {
  return (
    <main className="max-w-6xl mx-auto px-10 py-20">
      <h1 className="text-4xl font-semibold mb-12">People</h1>

      {/* PRINCIPAL INVESTIGATOR */}
      <section className="mb-20">
        <h2 className="text-2xl font-semibold mb-8 text-gray-700 uppercase tracking-widest text-sm">
          Principal Investigator
        </h2>

        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-8 flex flex-col md:flex-row gap-8 items-start">

          <Image
            src="/profile.jpg"
            alt="Dr. Manjul Sharma"
            width={140}
            height={140}
            className="rounded-full object-cover border-2 border-[#B87333]/20 shadow-md shrink-0"
          />

          <div className="flex-1">
            <h3 className="text-2xl font-semibold mb-1">Dr. Manjul Sharma</h3>
            <p className="text-gray-600 mb-1">Assistant Professor</p>
            <p className="text-gray-500 text-sm mb-4">
              Mechanical &amp; Aerospace Engineering · École Centrale School of Engineering · Mahindra University
            </p>

            <p className="text-gray-700 text-sm leading-relaxed mb-5">
              Dr. Sharma works on high-fidelity numerical simulations of turbulent and convective flows,
              with a focus on high-order methods, immersed boundary techniques, and GPU-accelerated
              high-performance computing. His current work, supported by an ANRF-PMECRG early career
              grant, targets machine-learning–augmented DNS of salt-finger convection.
            </p>

            {/* Research interests */}
            <div className="flex flex-wrap gap-2 mb-5">
              {["CFD", "Turbulence", "DNS", "Immersed Boundary", "HPC / GPU", "Convection"].map((tag) => (
                <span
                  key={tag}
                  className="text-xs font-medium px-3 py-1 rounded-full bg-[#B87333]/10 text-[#8B5520] border border-[#B87333]/20"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Links */}
            <div className="flex flex-wrap gap-3 text-sm">
              <a
                href="https://scholar.google.com/citations?user=O0spKioAAAAJ"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-md border border-gray-300 text-gray-600 hover:border-[#B87333] hover:text-[#B87333] transition text-xs font-medium"
              >
                Google Scholar
              </a>
              <a
                href="https://orcid.org/0000-0003-1845-2585"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-md border border-gray-300 text-gray-600 hover:border-[#B87333] hover:text-[#B87333] transition text-xs font-medium"
              >
                ORCID
              </a>
              <a
                href="/cv.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-md border border-[#B87333] text-[#B87333] hover:bg-[#B87333] hover:text-white transition text-xs font-medium"
              >
                Download CV
              </a>
              <a
                href="mailto:manjul.sharma@mahindrauniversity.edu.in"
                className="px-3 py-1.5 rounded-md border border-gray-300 text-gray-600 hover:border-[#B87333] hover:text-[#B87333] transition text-xs font-medium"
              >
                Email
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* GRADUATE STUDENTS */}
      <section className="mb-20">
        <h2 className="text-sm font-semibold mb-8 text-gray-700 uppercase tracking-widest">
          Graduate Students
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {gradStudents.map((s) => (
            <div
              key={s.name}
              className="relative bg-white border border-gray-100 rounded-xl p-6 shadow-sm overflow-hidden"
            >
              <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#B87333]" />
              <p className="text-base font-semibold text-gray-800 mb-1">{s.name}</p>
              <p className="text-sm text-gray-500">{s.degree} · {s.duration}</p>
            </div>
          ))}
        </div>

        {/* Recruiting note */}
        <div className="mt-6 bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-8 text-center">
          <p className="text-gray-500 text-sm mb-4">
            The lab is actively recruiting PhD students and research interns.
          </p>
          <a
            href="/opportunities"
            className="inline-block px-6 py-2 rounded-lg border border-[#B87333] text-[#B87333] hover:bg-[#B87333] hover:text-white transition text-sm font-medium"
          >
            View Open Positions →
          </a>
        </div>
      </section>

      {/* ALUMNI placeholder */}
      <section>
        <h2 className="text-sm font-semibold mb-6 text-gray-700 uppercase tracking-widest">
          Alumni
        </h2>
        <p className="text-gray-400 text-sm italic">Alumni will be listed here.</p>
      </section>
    </main>
  );
}
