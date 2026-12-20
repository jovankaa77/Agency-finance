import React, { useState, useMemo, useEffect } from 'react';
import { Edit, Trash2, Download, Eye, Hash, Search, X } from 'lucide-react';
import { Order } from '../../types';
import EditOrderModal from './EditOrderModal';
import { generatePDF } from '../../utils/pdfGenerator';

interface OrderTableProps {
  orders: Order[];
  onOrderUpdate: (order: Order) => Promise<void>;
  onOrderDelete: (orderId: string) => Promise<void>;
  agencyName: string;
  userType: 'agency' | 'worker';
}

const OrderTable: React.FC<OrderTableProps> = ({
  orders,
  onOrderUpdate,
  onOrderDelete,
  agencyName,
  userType
}) => {
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  
  // Filter and search states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedWorker, setSelectedWorker] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedWeek, setSelectedWeek] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedValidation, setSelectedValidation] = useState('');
  const [selectedPayroll, setSelectedPayroll] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 30;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedWorker, selectedMonth, selectedYear, selectedDate, selectedWeek, selectedStatus, selectedValidation, selectedPayroll]);

  // Get unique workers for filter dropdown
  const uniqueWorkers = useMemo(() => {
    const workers = orders
      .filter(order => order.workerName)
      .map(order => order.workerName!)
      .filter((worker, index, array) => array.indexOf(worker) === index)
      .sort();
    return workers;
  }, [orders]);

  // Generate years from 2025 to 2040
  const years = Array.from({ length: 16 }, (_, i) => 2025 + i);
  const months = [
    { value: '01', label: 'January' },
    { value: '02', label: 'February' },
    { value: '03', label: 'March' },
    { value: '04', label: 'April' },
    { value: '05', label: 'May' },
    { value: '06', label: 'June' },
    { value: '07', label: 'July' },
    { value: '08', label: 'August' },
    { value: '09', label: 'September' },
    { value: '10', label: 'October' },
    { value: '11', label: 'November' },
    { value: '12', label: 'December' }
  ];

  // Filter and search logic
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // Search filter
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = !searchTerm || 
        order.customerName.toLowerCase().includes(searchLower) ||
        order.orderId.toString().includes(searchLower) ||
        order.orderDate.includes(searchTerm) ||
        order.totalAmount.toString().includes(searchTerm) ||
        order.status.toLowerCase().includes(searchLower) ||
        order.validationStatus.toLowerCase().includes(searchLower) ||
        (order.workerName && order.workerName.toLowerCase().includes(searchLower));

      // Worker filter
      const matchesWorker = !selectedWorker || order.workerName === selectedWorker;

      // Month and year filter
      let matchesDate = true;
      if (selectedMonth || selectedYear) {
        const orderDate = new Date(order.orderDate);
        const orderMonth = (orderDate.getMonth() + 1).toString().padStart(2, '0');
        const orderYear = orderDate.getFullYear().toString();
        
        matchesDate = (!selectedMonth || orderMonth === selectedMonth) &&
                     (!selectedYear || orderYear === selectedYear);
      }

      // Exact date filter
      const matchesExactDate = !selectedDate || order.orderDate === selectedDate;

      // Weekly filter (within the selected month/year)
      let matchesWeek = true;
      if (selectedWeek && selectedMonth && selectedYear) {
        const orderDate = new Date(order.orderDate);
        const day = orderDate.getDate();
        const weekStart = (parseInt(selectedWeek) - 1) * 7 + 1;
        const weekEnd = weekStart + 6;
        const daysInMonth = new Date(
          parseInt(selectedYear),
          parseInt(selectedMonth),
          0
        ).getDate();
        matchesWeek =
          day >= weekStart &&
          (selectedWeek === '5' ? day <= daysInMonth : day <= weekEnd);
      }

      // Status filter
      const matchesStatus = !selectedStatus || order.status === selectedStatus;

      // Validation filter
      const matchesValidation = !selectedValidation || order.validationStatus === selectedValidation;

      // Payroll filter
      const orderPayroll = order.payrollStatus || 'Pending';
      const matchesPayroll = !selectedPayroll || orderPayroll === selectedPayroll;

      return matchesSearch && matchesWorker && matchesDate && matchesExactDate && matchesWeek && matchesStatus && matchesValidation && matchesPayroll;
    });
  }, [orders, searchTerm, selectedWorker, selectedMonth, selectedYear, selectedDate, selectedWeek, selectedStatus, selectedValidation, selectedPayroll]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  const handleEdit = (order: Order) => {
    setEditingOrder(order);
  };

  const handleDelete = async (orderId: string) => {
    if (window.confirm('Are you sure you want to delete this order?')) {
      await onOrderDelete(orderId);
    }
  };

  const handleView = (order: Order) => {
    setViewingOrder(order);
  };

  const handleDownloadAllPDF = async () => {
    try {
      const pdf = await generatePDF(filteredOrders, 'All Orders Report', agencyName);
      pdf.save(`${agencyName}_all_orders_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedWorker('');
    setSelectedMonth('');
    setSelectedYear('');
    setSelectedDate('');
    setSelectedWeek('');
    setSelectedStatus('');
    setSelectedValidation('');
    setSelectedPayroll('');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Success':
        return <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 rounded-full text-xs">Success</span>;
      case 'Proses':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300 rounded-full text-xs">Proses</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs">{status}</span>;
    }
  };

  const getPayrollBadge = (payrollStatus?: 'Pending' | 'Done') => {
    if (payrollStatus === 'Done') {
      return <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 rounded-full text-xs">Done</span>;
    }
    return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300 rounded-full text-xs">Pending</span>;
  };

  const getValidationBadge = (validationStatus: string) => {
    switch (validationStatus) {
      case 'Valid':
        return <span className="px-2 py-1 bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300 rounded-full text-xs">Valid</span>;
      case 'Non Valid':
        return <span className="px-2 py-1 bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 rounded-full text-xs">Non Valid</span>;
      case 'Pending':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300 rounded-full text-xs">Pending</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 rounded-full text-xs">{validationStatus}</span>;
    }
  };

  const formatCurrency = (amount: number) => {
    return `Rp ${amount.toLocaleString('id-ID')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID');
  };

  if (orders.length === 0) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">No orders yet</h3>
        <p className="text-gray-600 dark:text-gray-400">Start by adding your first order to track your business.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search and Filter Bar */}
      <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-lg border dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-8 gap-4 mb-4">
          {/* Search Input */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by name, order ID, date, amount, status..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:placeholder-gray-400"
              />
            </div>
          </div>

          {/* Worker Filter */}
          {userType === 'agency' && (
            <div>
              <select
                value={selectedWorker}
                onChange={(e) => setSelectedWorker(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              >
                <option value="">All Workers</option>
                {uniqueWorkers.map(worker => (
                  <option key={worker} value={worker}>{worker}</option>
                ))}
              </select>
            </div>
          )}

          {/* Exact Date Filter */}
          <div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
              title="Filter by exact date"
            />
          </div>

          {/* Week Filter */}
          <div>
            <select
              value={selectedWeek}
              onChange={(e) => setSelectedWeek(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Weeks</option>
              {[1, 2, 3, 4, 5].map(week => (
                <option key={week} value={week.toString()}>Week {week}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Status</option>
              <option value="Proses">Proses</option>
              <option value="Success">Success</option>
            </select>
          </div>

          {/* Validation Filter */}
          <div>
            <select
              value={selectedValidation}
              onChange={(e) => setSelectedValidation(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Validation</option>
              <option value="Valid">Valid</option>
              <option value="Non Valid">Non Valid</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          {/* Payroll Filter */}
          <div>
            <select
              value={selectedPayroll}
              onChange={(e) => setSelectedPayroll(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Payroll</option>
              <option value="Pending">Pending</option>
              <option value="Done">Done</option>
            </select>
          </div>

          {/* Month Filter */}
          <div>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Months</option>
              {months.map(month => (
                <option key={month.value} value={month.value}>{month.label}</option>
              ))}
            </select>
          </div>

          {/* Year Filter */}
          <div>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100"
            >
              <option value="">All Years</option>
              {years.map(year => (
                <option key={year} value={year.toString()}>{year}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter Actions */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Showing {filteredOrders.length} of {orders.length} orders
          </div>
          <button
            onClick={clearFilters}
            className="inline-flex items-center px-3 py-1 text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
          >
            <X className="h-4 w-4 mr-1" />
            Clear Filters
          </button>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex justify-end">
        <button
          onClick={handleDownloadAllPDF}
          className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
        >
          <Download className="h-4 w-4 mr-2" />
          Download PDF ({filteredOrders.length} orders)
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border border-gray-200 dark:bg-gray-800 dark:border-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700/50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Order ID
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Customer
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Order Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Order Date
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Deadline
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Amount
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Down Payments
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Validation
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Payroll
              </th>
              {userType === 'agency' && (
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                  Worker
                </th>
              )}
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase border-b dark:border-gray-700">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={userType === 'agency' ? 11 : 10} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                  No orders found matching your filters
                </td>
              </tr>
            ) : (
              paginatedOrders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    #{order.orderId}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    {order.customerName}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    {order.orderType}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    {formatDate(order.orderDate)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    {formatDate(order.deadline)}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    {formatCurrency(order.totalAmount)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                    <div className="space-y-1">
                      {order.downPayments.map((dp) => (
                        <div key={dp.id} className="text-xs">
                          <span className="font-medium">{dp.label}:</span> {formatCurrency(dp.amount || 0)}
                          {(dp.date || dp.time) && (
                            <span className="text-gray-500 dark:text-gray-400"> — {dp.date ? formatDate(dp.date) : ''}{dp.time ? ` ${dp.time}` : ''}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm border-b dark:border-gray-700">
                    {getStatusBadge(order.status)}
                  </td>
                  <td className="px-4 py-3 text-sm border-b dark:border-gray-700">
                    {getValidationBadge(order.validationStatus)}
                  </td>
                  <td className="px-4 py-3 text-sm border-b dark:border-gray-700">
                    {getPayrollBadge(order.payrollStatus)}
                  </td>
                  {userType === 'agency' && (
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 border-b dark:border-gray-700">
                      {order.workerName || 'by agency'}
                    </td>
                  )}
                  <td className="px-4 py-3 text-sm border-b dark:border-gray-700">
                    <div className="flex items-center justify-center space-x-2">
                      <button
                        onClick={() => handleView(order)}
                        className="text-blue-600 hover:text-blue-900 p-1 rounded hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-300 dark:hover:bg-blue-900/40"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {userType === 'agency' && (
                        <>
                          <button
                            onClick={() => handleEdit(order)}
                            className="text-indigo-600 hover:text-indigo-900 p-1 rounded hover:bg-indigo-50 dark:text-indigo-400 dark:hover:text-indigo-300 dark:hover:bg-indigo-900/40"
                            title="Edit Order"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(order.id)}
                            className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/40"
                            title="Delete Order"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          Showing {filteredOrders.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–
          {Math.min(currentPage * PAGE_SIZE, filteredOrders.length)} of {filteredOrders.length} orders
        </div>
        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (page) =>
                  page === 1 ||
                  page === totalPages ||
                  Math.abs(page - currentPage) <= 1
              )
              .map((page, idx, arr) => (
                <React.Fragment key={page}>
                  {idx > 0 && arr[idx - 1] !== page - 1 && (
                    <span className="px-1 text-gray-400">…</span>
                  )}
                  <button
                    onClick={() => setCurrentPage(page)}
                    className={`px-3 py-1.5 text-sm rounded-lg ${
                      page === currentPage
                        ? 'bg-blue-600 text-white'
                        : 'border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingOrder && (
        <EditOrderModal
          order={editingOrder}
          onUpdate={onOrderUpdate}
          onClose={() => setEditingOrder(null)}
          userType={userType}
        />
      )}

      {/* View Modal */}
      {viewingOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Order Details</h2>
                <button
                  onClick={() => setViewingOrder(null)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-gray-200 rounded-lg transition-colors"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Order ID</label>
                  <div className="flex items-center">
                    <Hash className="h-4 w-4 text-gray-400 dark:text-gray-500 mr-2" />
                    <span className="text-lg font-bold text-blue-600 dark:text-blue-400">#{viewingOrder.orderId}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Customer Name</label>
                  <p className="text-gray-900 dark:text-gray-100">{viewingOrder.customerName}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Order Type</label>
                  <p className="text-gray-900 dark:text-gray-100">{viewingOrder.orderType}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Total Amount</label>
                  <p className="text-lg font-semibold text-green-600 dark:text-green-400">
                    {formatCurrency(viewingOrder.totalAmount)}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Order Date</label>
                  <p className="text-gray-900 dark:text-gray-100">{formatDate(viewingOrder.orderDate)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Deadline</label>
                  <p className="text-gray-900 dark:text-gray-100">{formatDate(viewingOrder.deadline)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Status</label>
                  {getStatusBadge(viewingOrder.status)}
                </div>

                {userType === 'agency' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Validation Status</label>
                    {getValidationBadge(viewingOrder.validationStatus)}
                  </div>
                )}

                {userType === 'worker' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Validation Status</label>
                    {getValidationBadge(viewingOrder.validationStatus)}
                  </div>
                )}

                {userType === 'agency' && viewingOrder.workerName && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Worker</label>
                    <p className="text-gray-900 dark:text-gray-100">{viewingOrder.workerName}</p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-3">Down Payments</label>
                <div className="space-y-2">
                  {viewingOrder.downPayments.map((dp) => (
                    <div key={dp.id} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div>
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{dp.label}</span>
                        {(dp.date || dp.time) && (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {dp.date ? formatDate(dp.date) : ''}{dp.time ? ` — ${dp.time}` : ''}
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {formatCurrency(dp.amount || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderTable;