import { useState } from 'react'
import Header from './components/Header'
import AdminPage from './pages/AdminPage'
import OrderPage from './pages/OrderPage'
import { MENUS } from './data/menus'
import { applyInventoryDeduction } from './utils/admin'
import './App.css'

function createInitialInventory() {
  return MENUS.map((menu) => ({
    menuId: menu.id,
    menuName: menu.name,
    stock: 10,
  }))
}

function App() {
  const [currentPage, setCurrentPage] = useState('order')
  const [orders, setOrders] = useState([])
  const [inventory, setInventory] = useState(createInitialInventory)
  const [nextOrderId, setNextOrderId] = useState(1)

  const handleAddOrder = (orderPayload) => {
    const order = {
      id: nextOrderId,
      orderedAt: new Date().toISOString(),
      status: 'received',
      items: orderPayload.items,
      totalAmount: orderPayload.totalAmount,
    }

    setOrders((prev) => [...prev, order])
    setNextOrderId((prev) => prev + 1)
  }

  const handleInventoryChange = (menuId, delta) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.menuId === menuId
          ? { ...item, stock: Math.max(0, item.stock + delta) }
          : item,
      ),
    )
  }

  const handleOrderStatusChange = (orderId, nextStatus, order) => {
    if (nextStatus === 'completed' && order?.status === 'in_progress') {
      setInventory((prevInventory) =>
        applyInventoryDeduction(prevInventory, order.items),
      )
    }

    setOrders((prevOrders) => {
      const targetOrder = prevOrders.find((item) => item.id === orderId)

      if (!targetOrder || targetOrder.status === nextStatus) {
        return prevOrders
      }

      return prevOrders.map((item) =>
        item.id === orderId ? { ...item, status: nextStatus } : item,
      )
    })
  }

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={setCurrentPage} />
      {currentPage === 'order' ? (
        <OrderPage onOrderSubmit={handleAddOrder} />
      ) : (
        <AdminPage
          inventory={inventory}
          orders={orders}
          onInventoryChange={handleInventoryChange}
          onOrderStatusChange={handleOrderStatusChange}
        />
      )}
    </div>
  )
}

export default App
