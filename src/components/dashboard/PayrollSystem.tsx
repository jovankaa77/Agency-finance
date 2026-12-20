import React, { useMemo, useState } from "react";
import { BanknoteIcon, CheckCircle2 } from "lucide-react";
import { Order } from "../../types";

interface PayrollSystemProps {
  orders: Order[];
  onMarkPaid: (orderIds: string[], payrollDate: string) => Promise<void>;
  userType: "agency" | "worker";
}

const PayrollSystem: React.FC<PayrollSystemProps> = ({
  orders,
  onMarkPaid,
  userType,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [processing, setProcessing] = useState(false);
  const [workerFilter, setWorkerFilter] = useState("");
  const [periodType, setPeriodType] = useState<
    "weekly" | "monthly" | "yearly"
  >("monthly");
  const [selectedPeriodYear, setSelectedPeriodYear] = useState(
    new Date().getFullYear()
  );
  const [selectedPeriodMonth, setSelectedPeriodMonth] = useState(
    new Date().getMonth() + 1
  );
  const [selectedPeriodWeek, setSelectedPeriodWeek] = useState(1);

  const isAgency = userType === "agency";

  // Only orders with status Success and validation Valid can be payed
  const eligibleOrders = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === "Success" && order.validationStatus === "Valid"
      ),
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      workerFilter
        ? eligibleOrders.filter((order) => order.workerName === workerFilter)
        : eligibleOrders,
    [eligibleOrders, workerFilter]
  );

  const uniqueWorkers = useMemo(
    () =>
      Array.from(
        new Set(
          eligibleOrders
            .map((order) => order.workerName)
            .filter((name): name is string => Boolean(name))
        )
      ).sort(),
    [eligibleOrders]
  );

  const periodYears = Array.from({ length: 26 }, (_, i) => 2020 + i);
  const periodMonths = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];

  const matchesPeriod = (order: Order): boolean => {
    const orderDate = new Date(order.orderDate);
    if (orderDate.getFullYear() !== selectedPeriodYear) return false;
    if (periodType === "yearly") return true;
    if (orderDate.getMonth() + 1 !== selectedPeriodMonth) return false;
    if (periodType === "monthly") return true;
    const day = orderDate.getDate();
    const weekStart = (selectedPeriodWeek - 1) * 7 + 1;
    const weekEnd = weekStart + 6;
    const daysInMonth = new Date(
      selectedPeriodYear,
      selectedPeriodMonth,
      0
    ).getDate();
    return (
      day >= weekStart &&
      (selectedPeriodWeek === 5 ? day <= daysInMonth : day <= weekEnd)
    );
  };

  // Paid total: only orders with payroll status Done, following the active filters
  const paidOrders = useMemo(
    () =>
      filteredOrders.filter(
        (order) => matchesPeriod(order) && order.payrollStatus === "Done"
      ),
    [filteredOrders, periodType, selectedPeriodYear, selectedPeriodMonth, selectedPeriodWeek]
  );
  const paidTotal = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);

  const selectedOrders = filteredOrders.filter((o) =>
    selectedIds.includes(o.id)
  );
  const totalSelected = selectedOrders.reduce(
    (sum, order) => sum + order.totalAmount,
    0
  );

  const toggleOrder = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handlePayroll = async () => {
    if (selectedIds.length === 0) return;
    if (
      !window.confirm(
        `Pay ${selectedIds.length} order(s) with total ${formatCurrency(
          totalSelected
        )}? The selected orders will be marked as payed.`
      )
    ) {
      return;
    }
    setProcessing(true);
    try {
      await onMarkPaid(selectedIds, new Date().toISOString());
      setSelectedIds([]);
      setWorkerFilter("");
    } catch (error) {
      console.error("Error processing payroll:", error);
      alert("Failed to process payroll. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `Rp ${amount.toLocaleString("id-ID")}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("id-ID");
  };

  if (eligibleOrders.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-12 text-center">
        <BanknoteIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No orders ready for payroll
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Orders can only be payed once their status is Success and validation
          is Valid.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Period Filters + Paid Total */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
              Period:
            </label>
            <select
              value={periodType}
              onChange={(e) =>
                setPeriodType(e.target.value as "weekly" | "monthly" | "yearly")
              }
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            {periodType !== "yearly" && (
              <select
                value={selectedPeriodMonth}
                onChange={(e) => setSelectedPeriodMonth(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                {periodMonths.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            )}
            {periodType === "weekly" && (
              <select
                value={selectedPeriodWeek}
                onChange={(e) => setSelectedPeriodWeek(parseInt(e.target.value))}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              >
                {[1, 2, 3, 4, 5].map((week) => (
                  <option key={week} value={week}>
                    Week {week}
                  </option>
                ))}
              </select>
            )}
            <select
              value={selectedPeriodYear}
              onChange={(e) => setSelectedPeriodYear(parseInt(e.target.value))}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              {periodYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              Total payed ({periodType === "weekly" ? `Week ${selectedPeriodWeek}, ` : ""}
              {periodType !== "yearly" ? `${periodMonths[selectedPeriodMonth - 1].label}, ` : ""}
              {selectedPeriodYear})
            </div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {formatCurrency(paidTotal)}
            </div>
            <div className="text-xs text-gray-400 dark:text-gray-500">
              {paidOrders.length} order(s) with payroll status Done
            </div>
          </div>
        </div>
      </div>

      {/* Selection Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Payroll (Gajian)
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              {isAgency
                ? "Select Success orders with Valid status to include in payroll"
                : "View your payroll status. Only the agency can process payroll."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={workerFilter}
              onChange={(e) => setWorkerFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              <option value="">All Workers</option>
              {uniqueWorkers.map((worker) => (
                <option key={worker} value={worker}>
                  {worker}
                </option>
              ))}
            </select>
            {isAgency && (
              <>
                <button
                  onClick={() =>
                    setSelectedIds(
                      filteredOrders.every((o) => selectedIds.includes(o.id)) &&
                      filteredOrders.length > 0
                        ? []
                        : Array.from(
                            new Set([...selectedIds, ...filteredOrders.map((o) => o.id)])
                          )
                    )
                  }
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-sm font-medium"
                >
                  {filteredOrders.length > 0 &&
                  filteredOrders.every((o) => selectedIds.includes(o.id))
                    ? "Deselect All"
                    : "Select All"}
                </button>
                <button
                  onClick={handlePayroll}
                  disabled={selectedIds.length === 0 || processing}
                  className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-medium rounded-lg hover:from-green-700 hover:to-emerald-700 transition-all duration-200 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <BanknoteIcon className="h-4 w-4 mr-2" />
                  {processing ? "Processing..." : "Process Payroll"}
                </button>
              </>
            )}
          </div>
        </div>

        {isAgency && selectedIds.length > 0 && (
          <div className="mt-4 flex items-center justify-between bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
            <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
              {selectedIds.length} order(s) selected
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                Total to pay
              </div>
              <div className="text-xl font-bold text-green-600 dark:text-green-400">
                {formatCurrency(totalSelected)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-x-auto">
        <table className="min-w-full bg-white dark:bg-gray-800">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              {isAgency && (
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700 w-12">
                  <input
                    type="checkbox"
                    checked={
                      filteredOrders.length > 0 &&
                      filteredOrders.every((o) => selectedIds.includes(o.id))
                    }
                    onChange={() =>
                      setSelectedIds(
                        filteredOrders.every((o) => selectedIds.includes(o.id))
                          ? selectedIds.filter(
                              (id) => !filteredOrders.some((o) => o.id === id)
                            )
                          : Array.from(
                              new Set([
                                ...selectedIds,
                                ...filteredOrders.map((o) => o.id),
                              ])
                            )
                      )
                    }
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
              )}
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Order ID
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Customer
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Order Date
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Worker
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Amount
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Payroll Status
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={isAgency ? 7 : 6} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                  No orders found matching your filters
                </td>
              </tr>
            ) : (
            filteredOrders.map((order) => (
              <tr
                key={order.id}
                className={`transition-colors ${
                  isAgency && selectedIds.includes(order.id)
                    ? "bg-blue-50 dark:bg-blue-900/20"
                    : "hover:bg-gray-50 dark:hover:bg-gray-700/50"
                }`}
              >
                {isAgency && (
                  <td className="px-4 py-3 border-b dark:border-gray-700">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleOrder(order.id)}
                      className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                )}
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                  #{order.orderId}
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                  {order.customerName}
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                  {formatDate(order.orderDate)}
                </td>
                <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                  {order.workerName || "by agency"}
                </td>
                <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                  {formatCurrency(order.totalAmount)}
                </td>
                <td className="px-4 py-3 text-sm border-b dark:border-gray-700">
                  {order.payrollStatus === "Done" ? (
                    <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 rounded-full text-xs">
                      Done
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300 rounded-full text-xs">
                      Pending
                    </span>
                  )}
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PayrollSystem;
