import { useRef, useState } from 'react'
import Header from './components/Header'
import AdminPage from './pages/AdminPage'
import OrderPage from './pages/OrderPage'
import { MENUS } from './data/menus'
import {
  applyInventoryDeduction,
  getInventoryShortage,
  getNextOrderStatus,
} from './utils/admin'
import './App.css'

function createInitialInventory() {
  return MENUS.map((menu) => ({
    menuId: menu.id,
    menuName: menu.name,
    stock: 10,
  }))
}

function App() {
  const statusChangeGuard = useRef(new Set())
  const [currentPage, setCurrentPage] = useState('order')
  const [orders, setOrders] = useState([])
  const [inventory, setInventory] = useState(createInitialInventory)
  const [nextOrderId, setNextOrderId] = useState(1)
  const [orderActionMessage, setOrderActionMessage] = useState('')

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

  const handleOrderStatusChange = (orderId, nextStatus) => {
    const guardKey = `${orderId}:${nextStatus}`

    if (statusChangeGuard.current.has(guardKey)) {
      return
    }

    const currentOrder = orders.find((item) => item.id === orderId)

    if (!currentOrder || currentOrder.status === nextStatus) {
      return
    }

    if (getNextOrderStatus(currentOrder.status) !== nextStatus) {
      return
    }

    if (nextStatus === 'completed') {
      const shortage = getInventoryShortage(inventory, currentOrder.items)

      if (shortage.length > 0) {
        const menuNames = shortage.map((item) => item.menuName).join(', ')
        setOrderActionMessage(
          `재고가 부족해 제조를 완료할 수 없습니다: ${menuNames}`,
        )
        return
      }
    }

    statusChangeGuard.current.add(guardKey)

    if (nextStatus === 'completed') {
      setInventory((prevInventory) =>
        applyInventoryDeduction(prevInventory, currentOrder.items),
      )
    }

    setOrderActionMessage('')
    setOrders((prevOrders) =>
      prevOrders.map((item) =>
        item.id === orderId ? { ...item, status: nextStatus } : item,
      ),
    )
  }

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={setCurrentPage} />
      <div className="app__page" hidden={currentPage !== 'order'}>
        <OrderPage inventory={inventory} onOrderSubmit={handleAddOrder} />
      </div>
      <div className="app__page" hidden={currentPage !== 'admin'}>
        <AdminPage
          inventory={inventory}
          orders={orders}
          orderActionMessage={orderActionMessage}
          onInventoryChange={handleInventoryChange}
          onOrderStatusChange={handleOrderStatusChange}
        />
      </div>
    </div>
  )
}

export default App
