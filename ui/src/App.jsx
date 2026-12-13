import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header'
import AdminPage from './pages/AdminPage'
import OrderPage from './pages/OrderPage'
import {
  getErrorMessage,
  getInventory,
  getMenus,
  getOrders,
  updateInventory,
  updateOrderStatus,
} from './api'
import { getNextOrderStatus } from './utils/admin'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('order')
  const [menus, setMenus] = useState([])
  const [orders, setOrders] = useState([])
  const [inventory, setInventory] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [orderActionMessage, setOrderActionMessage] = useState('')
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [updatingMenuId, setUpdatingMenuId] = useState(null)

  const refresh = useCallback(async ({ silent = false } = {}) => {
    try {
      const [menuData, inventoryData, orderData] = await Promise.all([
        getMenus(),
        getInventory(),
        getOrders(),
      ])
      setMenus(menuData.menus)
      setInventory(inventoryData.inventory)
      setOrders(orderData.orders)
      if (!silent) {
        setLoadError('')
      }
    } catch (error) {
      if (!silent) {
        setLoadError(getErrorMessage(error))
      }
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => {
      refresh({ silent: true })
    }, 15000)

    return () => clearInterval(timer)
  }, [refresh])

  const handleInventoryChange = async (menuId, delta) => {
    const current = inventory.find((item) => item.menuId === menuId)

    if (!current || updatingMenuId != null) {
      return
    }

    const nextStock = current.stock + delta

    if (nextStock < 0) {
      return
    }

    setUpdatingMenuId(menuId)
    setOrderActionMessage('')

    try {
      const updated = await updateInventory(menuId, nextStock)
      setInventory((prev) =>
        prev.map((item) => (item.menuId === menuId ? updated : item)),
      )
    } catch (error) {
      setOrderActionMessage(getErrorMessage(error))
    } finally {
      setUpdatingMenuId(null)
    }
  }

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    const currentOrder = orders.find((item) => item.id === orderId)

    if (
      updatingOrderId != null ||
      !currentOrder ||
      getNextOrderStatus(currentOrder.status) !== nextStatus
    ) {
      return
    }

    setUpdatingOrderId(orderId)
    setOrderActionMessage('')

    try {
      const updated = await updateOrderStatus(orderId, nextStatus)
      setOrders((prevOrders) =>
        prevOrders.map((item) => (item.id === orderId ? updated : item)),
      )
    } catch (error) {
      setOrderActionMessage(getErrorMessage(error))
    } finally {
      setUpdatingOrderId(null)
    }
  }

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={setCurrentPage} />
      {loadError && (
        <div className="app__banner" role="alert">
          <p>{loadError}</p>
          <button type="button" onClick={() => refresh()}>
            다시 시도
          </button>
        </div>
      )}
      <div className="app__page" hidden={currentPage !== 'order'}>
        <OrderPage
          menus={menus}
          inventory={inventory}
          isLoading={isLoading}
          onOrdered={() => refresh({ silent: true })}
        />
      </div>
      <div className="app__page" hidden={currentPage !== 'admin'}>
        <AdminPage
          inventory={inventory}
          orders={orders}
          isLoading={isLoading}
          orderActionMessage={orderActionMessage}
          updatingMenuId={updatingMenuId}
          updatingOrderId={updatingOrderId}
          onInventoryChange={handleInventoryChange}
          onOrderStatusChange={handleOrderStatusChange}
        />
      </div>
    </div>
  )
}

export default App
