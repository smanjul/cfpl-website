import Navbar from "@/components/Navbar";

const grants = [
  {
    title: "GPU-Accelerated Machine-Learning Framework for Direct Numerical Simulation and Reduced-Order Modelling of Salt-Finger Convection",
    agency: "ANRF-PMECRG",
    role: "PI",
    duration: "2026 – 2029",
    amount: "₹ 60 Lakhs",
  },
  {
    title: "Investigation of Wake–Blade Interaction and Aeroelastic Response in a Linear Cascade",
    agency: "Mahindra University (Internal Research Grant)",
    role: "Co-PI",
    duration: "2026 - 2028",
    amount: "₹ 6.4 Lakhs",
  },
];

export default function Funding() {
  return (
    <>
      {/*<Navbar />*/}

      <main className="max-w-5xl mx-auto px-10 py-20">
        <h1 className="text-4xl font-semibold mb-12">Funding</h1>

        <div className="space-y-8">
          {grants.map((g, i) => (
            <div key={i} className="flex gap-4">

              {/* Number */}
              <span className="w-10 text-gray-500 pt-0.5 shrink-0">
                [{i + 1}]
              </span>

              {/* Content */}
              <div className="text-gray-800 leading-relaxed">
                <p className="font-semibold mb-1">{g.title}</p>

                <div className="flex items-center gap-2 mt-1">
                  <span className="text-gray-600 text-sm">{g.agency}</span>
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
                      g.role === "PI"
                        ? "bg-[#B87333] text-white border-[#B87333]"
                        : "text-[#B87333] border-[#B87333] bg-white"
                    }`}
                  >
                    {g.role}
                  </span>
                </div>

                <p className="text-sm text-gray-500 mt-1">
                  Duration: {g.duration} &nbsp;|&nbsp; Amount: {g.amount}
                </p>
              </div>

            </div>
          ))}
        </div>
      </main>
    </>
  );
}
