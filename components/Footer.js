import Link from "next/link";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-300 mt-auto">
      <div className="max-w-6xl mx-auto px-10 py-14 grid md:grid-cols-3 gap-10">

        {/* COLUMN 1 — Identity */}
        <div>
          <p className="text-white font-semibold text-sm mb-1 tracking-wide uppercase">
            Complex Flow Physics Lab
          </p>
          <p className="text-gray-400 text-sm leading-relaxed">
            École Centrale School of Engineering<br />
            Mahindra University<br />
            Hyderabad – 500 043, India
          </p>
          <p className="text-gray-400 text-sm mt-3">
            <a
              href="mailto:manjul.sharma@mahindrauniversity.edu.in"
              className="hover:text-[#B87333] transition"
            >
              manjul.sharma@mahindrauniversity.edu.in
            </a>
          </p>
        </div>

        {/* COLUMN 2 — Navigation */}
        <div>
          <p className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">
            Navigate
          </p>
          <ul className="space-y-2 text-sm">
            {[
              { label: "Home", href: "/" },
              { label: "Research", href: "/research" },
              { label: "Publications", href: "/publications" },
              { label: "About PI", href: "/about" },
              { label: "People", href: "/people" },
              { label: "Funding", href: "/funding" },
              { label: "Teaching", href: "/teaching" },
              { label: "Opportunities", href: "/opportunities" },
              { label: "Contact", href: "/contact" },
            ].map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className="hover:text-[#B87333] transition">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* COLUMN 3 — External links */}
        <div>
          <p className="text-white font-semibold text-sm mb-4 tracking-wide uppercase">
            Profiles
          </p>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href="https://scholar.google.com/citations?user=O0spKioAAAAJ"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B87333] transition"
              >
                Google Scholar
              </a>
            </li>
            <li>
              <a
                href="https://orcid.org/0000-0003-1845-2585"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B87333] transition"
              >
                ORCID
              </a>
            </li>
            <li>
              <a
                href="https://www.mahindrauniversity.edu.in/faculty/manjul-sharma/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B87333] transition"
              >
                University Profile
              </a>
            </li>
            <li>
              <a
                href="https://github.com/smanjul"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#B87333] transition"
              >
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800 py-5 px-10">
        <p className="text-center text-xs text-gray-500">
          © {year} Complex Flow Physics Lab · Mahindra University · Hyderabad
        </p>
      </div>
    </footer>
  );
}
