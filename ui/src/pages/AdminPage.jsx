import { useMemo } from 'react'
import { formatPrice } from '../utils/cart'
import {
  formatOrderDateTime,
  formatOrderItemSummary,
  getDashboardStats,
  getOrderActionLabel,
  getNextOrderStatus,
  getStockStatus,
  isToday,
} from '../utils/admin'
import './AdminPage.css'

function AdminPage({
  inventory,
  orders,
  isLoading,
  orderActionMessage,
  updatingMenuId,
  updatingOrderId,
  onInventoryChange,
  onOrderStatusChange,
}) {
  const todayOrders = useMemo(
    () => orders.filter((order) => isToday(order.orderedAt)),
    [orders],
  )
  const dashboardStats = useMemo(() => getDashboardStats(todayOrders), [todayOrders])

  const sortedOrders = useMemo(
    () => [...todayOrders].sort((a, b) => new Date(b.orderedAt) - new Date(a.orderedAt)),
    [todayOrders],
  )

  const handleStockChange = (menuId, delta) => {
    onInventoryChange(menuId, delta)
  }

  const handleOrderAction = (order) => {
    const nextStatus = getNextOrderStatus(order.status)

    if (nextStatus) {
      onOrderStatusChange(order.id, nextStatus)
    }
  }

  return (
    <main className="admin-page">
      <section className="admin-section">
        <h2 className="admin-section__title">관리자 대시보드</h2>
        <div className="dashboard-stats">
          <article className="dashboard-stat-card">
            <p className="dashboard-stat-card__label">총 주문</p>
            <p className="dashboard-stat-card__value">{dashboardStats.total}</p>
          </article>
          <article className="dashboard-stat-card">
            <p className="dashboard-stat-card__label">주문 접수</p>
            <p className="dashboard-stat-card__value">{dashboardStats.received}</p>
          </article>
          <article className="dashboard-stat-card">
            <p className="dashboard-stat-card__label">제조 중</p>
            <p className="dashboard-stat-card__value">{dashboardStats.inProgress}</p>
          </article>
          <article className="dashboard-stat-card">
            <p className="dashboard-stat-card__label">제조 완료</p>
            <p className="dashboard-stat-card__value">{dashboardStats.completed}</p>
          </article>
        </div>
      </section>

      <section className="admin-section">
        <h2 className="admin-section__title">재고 현황</h2>
        <div className="inventory-grid">
          {isLoading ? (
            <p className="admin-section__empty">재고를 불러오는 중입니다.</p>
          ) : (
            inventory.map((item) => {
            const status = getStockStatus(item.stock)

            return (
              <article key={item.menuId} className="inventory-card">
                <div className="inventory-card__summary">
                  <h3 className="inventory-card__name">{item.menuName}</h3>
                  <p className="inventory-card__stock">{item.stock}개</p>
                  <span className={`inventory-card__status inventory-card__status--${status.tone}`}>
                    {status.label}
                  </span>
                </div>
                <div className="inventory-card__controls">
                  <button
                    type="button"
                    className="inventory-card__btn"
                    aria-label={`${item.menuName} 재고 감소`}
                    disabled={item.stock === 0 || updatingMenuId === item.menuId}
                    onClick={() => handleStockChange(item.menuId, -1)}
                  >
                    -
                  </button>
                  <button
                    type="button"
                    className="inventory-card__btn"
                    aria-label={`${item.menuName} 재고 증가`}
                    disabled={updatingMenuId === item.menuId}
                    onClick={() => handleStockChange(item.menuId, 1)}
                  >
                    +
                  </button>
                </div>
              </article>
            )
          })
          )}
        </div>
      </section>

      <section className="admin-section">
        <h2 className="admin-section__title">주문 현황</h2>
        {orderActionMessage && (
          <p className="admin-section__error" role="alert">
            {orderActionMessage}
          </p>
        )}
        {isLoading ? (
          <p className="admin-section__empty">주문을 불러오는 중입니다.</p>
        ) : sortedOrders.length === 0 ? (
          <p className="admin-section__empty">접수된 주문이 없습니다.</p>
        ) : (
          <ul className="order-list">
            {sortedOrders.map((order) => {
              const actionLabel = getOrderActionLabel(order.status)
              const isUpdating = updatingOrderId === order.id

              return (
                <li key={order.id} className="order-card">
                  <div className="order-card__info">
                    <time className="order-card__time" dateTime={order.orderedAt}>
                      {formatOrderDateTime(order.orderedAt)}
                    </time>
                    <p className="order-card__items">{formatOrderItemSummary(order.items)}</p>
                  </div>
                  <p className="order-card__amount">{formatPrice(order.totalAmount)}</p>
                  {actionLabel ? (
                    <button
                      type="button"
                      className="order-card__action-btn"
                      disabled={isUpdating}
                      onClick={() => handleOrderAction(order)}
                    >
                      {isUpdating ? '처리 중...' : actionLabel}
                    </button>
                  ) : (
                    <span className="order-card__completed">제조 완료</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </main>
  )
}

export default AdminPage
