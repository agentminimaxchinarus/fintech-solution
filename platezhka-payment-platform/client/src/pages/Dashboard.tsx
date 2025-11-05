import { Link } from "wouter";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-slate-900">
      {/* Header */}
      <header className="border-b border-slate-700 bg-slate-800">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold">₽</span>
                </div>
                <h1 className="text-xl font-bold text-white">Platezhka</h1>
              </div>
            </Link>
            <button className="px-4 py-2 bg-slate-700 text-white rounded hover:bg-slate-600 transition">
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Balance Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-2">Available Balance</p>
            <p className="text-3xl font-bold text-white mb-4">$10,500.00</p>
            <div className="flex gap-2">
              <button className="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition">
                Send
              </button>
              <button className="flex-1 px-4 py-2 bg-slate-700 text-white rounded hover:bg-slate-600 transition">
                Receive
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-4">This Month</p>
            <div className="space-y-3">
              <div>
                <p className="text-slate-400 text-xs">Transactions</p>
                <p className="text-2xl font-bold text-white">42</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Total Volume</p>
                <p className="text-2xl font-bold text-white">$125,430</p>
              </div>
            </div>
          </div>

          {/* Performance */}
          <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
            <p className="text-slate-400 text-sm mb-4">System Health</p>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Uptime</span>
                <span className="text-green-400 font-semibold">99.99%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">Avg Latency</span>
                <span className="text-green-400 font-semibold">145ms</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-sm">TPS</span>
                <span className="text-green-400 font-semibold">1,245</span>
              </div>
            </div>
          </div>
        </div>

        {/* Analytics Link */}
        <div className="mb-6">
          <Link href="/analytics">
            <button className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold">
              View Detailed Analytics →
            </button>
          </Link>
        </div>

        {/* Recent Transactions */}
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6">
          <h2 className="text-xl font-bold text-white mb-4">Recent Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">Date</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">Type</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">Amount</th>
                  <th className="text-left py-3 px-4 text-slate-400 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { date: "2024-10-29", type: "P2P Transfer", amount: "$500.00", status: "Completed" },
                  { date: "2024-10-28", type: "Invoice Payment", amount: "$2,300.00", status: "Completed" },
                  { date: "2024-10-27", type: "Payout", amount: "$1,000.00", status: "Pending" },
                  { date: "2024-10-26", type: "P2P Transfer", amount: "$250.00", status: "Completed" },
                  { date: "2024-10-25", type: "Card Payment", amount: "$75.50", status: "Completed" },
                ].map((tx, i) => (
                  <tr key={i} className="border-b border-slate-700 hover:bg-slate-700/50 transition">
                    <td className="py-3 px-4 text-slate-300">{tx.date}</td>
                    <td className="py-3 px-4 text-slate-300">{tx.type}</td>
                    <td className="py-3 px-4 text-white font-semibold">{tx.amount}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          tx.status === "Completed"
                            ? "bg-green-900 text-green-200"
                            : "bg-yellow-900 text-yellow-200"
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
