import { Link } from "wouter";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-900/50 backdrop-blur">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">₽</span>
              </div>
              <h1 className="text-2xl font-bold text-white">Platezhka</h1>
            </div>
            <nav className="flex gap-6">
              <a href="#features" className="text-slate-300 hover:text-white transition">
                Features
              </a>
              <a href="#pricing" className="text-slate-300 hover:text-white transition">
                Pricing
              </a>
              <a href="#docs" className="text-slate-300 hover:text-white transition">
                Docs
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="container mx-auto px-4 py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-5xl font-bold text-white mb-6">
            24/7 Payment Platform for <span className="bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">B2B, B2C & P2P</span>
          </h2>
          <p className="text-xl text-slate-300 mb-8">
            Instant settlements, multi-currency support, and enterprise-grade security. Process 2,000+ transactions per second with p95 latency under 300ms.
          </p>
          <div className="flex gap-4 justify-center">
            <Link href="/dashboard">
              <button className="px-8 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-semibold hover:shadow-lg hover:shadow-blue-500/50 transition">
                Get Started
              </button>
            </Link>
            <button className="px-8 py-3 border border-slate-600 text-white rounded-lg font-semibold hover:bg-slate-800 transition">
              View Docs
            </button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container mx-auto px-4 py-24">
        <h3 className="text-3xl font-bold text-white mb-12 text-center">Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { title: "Instant Settlements", desc: "ICE module processes payments in <100ms with AML/Fraud checks" },
            { title: "Multi-Currency", desc: "Support for 100+ currencies with real-time exchange rates" },
            { title: "High Performance", desc: "2,000+ TPS with p95 ≤ 300ms and p99 ≤ 700ms" },
            { title: "Enterprise Security", desc: "OAuth2, MFA, TLS 1.3, AES-256 encryption, PCI-DSS compliant" },
            { title: "HA/DR Ready", desc: "Active-active setup, RPO ≤ 5min, RTO ≤ 15min" },
            { title: "Webhook System", desc: "Guaranteed delivery with HMAC signatures and retries" },
          ].map((feature, i) => (
            <div key={i} className="bg-slate-800/50 border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition">
              <h4 className="text-lg font-semibold text-white mb-2">{feature.title}</h4>
              <p className="text-slate-400">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Metrics */}
      <section className="container mx-auto px-4 py-24">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {[
            { label: "TPS", value: "2,000+" },
            { label: "p95 Latency", value: "<300ms" },
            { label: "Uptime SLA", value: "99.9%" },
            { label: "Currencies", value: "100+" },
          ].map((metric, i) => (
            <div key={i} className="text-center">
              <div className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mb-2">
                {metric.value}
              </div>
              <p className="text-slate-400">{metric.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-700 bg-slate-900/50 backdrop-blur">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-slate-400">
            <p>&copy; 2024 Platezhka. All rights reserved.</p>
            <p className="text-sm mt-2">Enterprise-grade payment platform for modern businesses.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
