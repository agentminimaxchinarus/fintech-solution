import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function Analytics() {
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    status: "",
    type: "",
    currency: "",
    accountId: "",
    sortBy: "date",
    sortOrder: "desc",
    limit: 50,
    offset: 0,
  });

  // Fetch stats
  const { data: stats, isLoading: statsLoading } = trpc.analytics.getTransactionStats.useQuery({
    startDate: filters.startDate ? new Date(filters.startDate) : undefined,
    endDate: filters.endDate ? new Date(filters.endDate) : undefined,
    status: (filters.status as any) || undefined,
    type: (filters.type as any) || undefined,
    currency: filters.currency || undefined,
    accountId: filters.accountId || undefined,
    sortBy: (filters.sortBy as any) || undefined,
    sortOrder: (filters.sortOrder as any) || undefined,
    limit: filters.limit,
    offset: filters.offset,
  });

  // Fetch list
  const { data: list, isLoading: listLoading } = trpc.analytics.getTransactionList.useQuery({
    startDate: filters.startDate ? new Date(filters.startDate) : undefined,
    endDate: filters.endDate ? new Date(filters.endDate) : undefined,
    status: (filters.status as any) || undefined,
    type: (filters.type as any) || undefined,
    currency: filters.currency || undefined,
    accountId: filters.accountId || undefined,
    sortBy: (filters.sortBy as any) || undefined,
    sortOrder: (filters.sortOrder as any) || undefined,
    limit: filters.limit,
    offset: filters.offset,
  });

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value, offset: 0 });
  };

  const handleReset = () => {
    setFilters({
      startDate: "",
      endDate: "",
      status: "",
      type: "",
      currency: "",
      accountId: "",
      sortBy: "date",
      sortOrder: "desc",
      limit: 50,
      offset: 0,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "CLEARED":
        return "text-green-600";
      case "FAILED":
        return "text-red-600";
      case "PENDING":
        return "text-yellow-600";
      case "REVERSED":
        return "text-orange-600";
      default:
        return "text-gray-600";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Transaction Analytics</h1>
        <p className="text-gray-600 mt-2">View detailed transaction statistics with filters and sorting</p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="p-6">
            <div className="text-sm font-medium text-gray-600">Total Transactions</div>
            <div className="text-3xl font-bold mt-2">{stats.totalCount}</div>
          </Card>
          <Card className="p-6">
            <div className="text-sm font-medium text-gray-600">Total Amount</div>
            <div className="text-3xl font-bold mt-2">{stats.totalAmount}</div>
          </Card>
          <Card className="p-6">
            <div className="text-sm font-medium text-gray-600">Success Rate</div>
            <div className="text-3xl font-bold mt-2 text-green-600">{stats.successRate}%</div>
          </Card>
          <Card className="p-6">
            <div className="text-sm font-medium text-gray-600">Average Amount</div>
            <div className="text-3xl font-bold mt-2">{stats.avgAmount}</div>
          </Card>
        </div>
      )}

      {/* Charts */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">By Status</h3>
            <div className="space-y-3">
              {Object.entries(stats.byStatus).map(([status, count]) => (
                <div key={status} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{status}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${stats.totalCount > 0 ? (count / stats.totalCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold mb-4">By Type</h3>
            <div className="space-y-3">
              {Object.entries(stats.byType).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{type}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full"
                        style={{
                          width: `${stats.totalCount > 0 ? (count / stats.totalCount) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Filters & Sorting</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="text-sm font-medium">Start Date</label>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">End Date</label>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Status</label>
            <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="CLEARED">Cleared</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
                <SelectItem value="REVERSED">Reversed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Type</label>
            <Select value={filters.type} onValueChange={(value) => handleFilterChange("type", value)}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                <SelectItem value="P2P">P2P</SelectItem>
                <SelectItem value="B2B">B2B</SelectItem>
                <SelectItem value="B2C">B2C</SelectItem>
                <SelectItem value="CARD">Card</SelectItem>
                <SelectItem value="CRYPTO">Crypto</SelectItem>
                <SelectItem value="OFFLINE">Offline</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Currency</label>
            <Input
              placeholder="USD, EUR, KZT..."
              value={filters.currency}
              onChange={(e) => handleFilterChange("currency", e.target.value.toUpperCase())}
              className="mt-1"
              maxLength={3}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Sort By</label>
            <Select value={filters.sortBy} onValueChange={(value) => handleFilterChange("sortBy", value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="status">Status</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium">Order</label>
            <Select value={filters.sortOrder} onValueChange={(value) => handleFilterChange("sortOrder", value)}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Descending</SelectItem>
                <SelectItem value="asc">Ascending</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Button onClick={handleReset} variant="outline" className="w-full">
              Reset
            </Button>
          </div>
        </div>
      </Card>

      {/* Transaction List */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Transactions</h3>
        {listLoading ? (
          <div className="text-center py-8 text-gray-500">Loading transactions...</div>
        ) : list && list.items.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>From Account</TableHead>
                    <TableHead>To Account</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {list.items.map((payment: any) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-mono text-sm">{payment.id.slice(0, 8)}...</TableCell>
                      <TableCell className="font-mono text-sm">{payment.fromAccountId.slice(0, 8)}...</TableCell>
                      <TableCell className="font-mono text-sm">{payment.toAccountId.slice(0, 8)}...</TableCell>
                      <TableCell>
                        {payment.amount} {payment.currency}
                      </TableCell>
                      <TableCell>
                        <span className="px-2 py-1 bg-gray-100 rounded text-sm">{payment.type}</span>
                      </TableCell>
                      <TableCell>
                        <span className={`font-semibold ${getStatusColor(payment.state)}`}>{payment.state}</span>
                      </TableCell>
                      <TableCell className="text-sm">{new Date(payment.createdAt).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-gray-600">
                Showing {list.offset + 1} to {Math.min(list.offset + list.limit, list.total)} of {list.total}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setFilters({ ...filters, offset: Math.max(0, filters.offset - filters.limit) })}
                  disabled={filters.offset === 0}
                  variant="outline"
                >
                  Previous
                </Button>
                <Button
                  onClick={() => setFilters({ ...filters, offset: filters.offset + filters.limit })}
                  disabled={!list.hasMore}
                  variant="outline"
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-gray-500">No transactions found</div>
        )}
      </Card>
    </div>
  );
}
