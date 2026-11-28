export function formatOrderDateTime(isoString) {
  const date = new Date(isoString)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${month}월 ${day}일 ${hours}:${minutes}`
}

export function getStockStatus(stock) {
  if (stock === 0) {
    return { label: '품절', tone: 'danger' }
  }

  if (stock < 5) {
    return { label: '주의', tone: 'warning' }
  }

  return { label: '정상', tone: 'success' }
}

export function getDashboardStats(orders) {
  return {
    total: orders.length,
    received: orders.filter((order) => order.status === 'received').length,
    inProgress: orders.filter((order) => order.status === 'in_progress').length,
    completed: orders.filter((order) => order.status === 'completed').length,
  }
}

export function formatOrderItemSummary(items) {
  return items
    .map((item) => {
      const optionPart =
        item.options?.length > 0 ? ` (${item.options.join(', ')})` : ''
      return `${item.menuName}${optionPart} x ${item.quantity}`
    })
    .join(', ')
}

export function getNextOrderStatus(currentStatus) {
  if (currentStatus === 'received') {
    return 'in_progress'
  }

  if (currentStatus === 'in_progress') {
    return 'completed'
  }

  return null
}

export function getOrderActionLabel(status) {
  if (status === 'received') {
    return '제조 시작'
  }

  if (status === 'in_progress') {
    return '제조 완료'
  }

  return null
}

function sumQuantityByMenuId(orderItems) {
  return orderItems.reduce((acc, item) => {
    acc[item.menuId] = (acc[item.menuId] ?? 0) + item.quantity
    return acc
  }, {})
}

export function getInventoryShortage(inventory, orderItems) {
  const quantityByMenuId = sumQuantityByMenuId(orderItems)

  return inventory.filter(
    (item) => (quantityByMenuId[item.menuId] ?? 0) > item.stock,
  )
}

export function applyInventoryDeduction(inventory, orderItems) {
  const quantityByMenuId = sumQuantityByMenuId(orderItems)

  return inventory.map((item) => {
    const quantityToDeduct = quantityByMenuId[item.menuId] ?? 0

    if (quantityToDeduct === 0) {
      return item
    }

    return {
      ...item,
      stock: Math.max(0, item.stock - quantityToDeduct),
    }
  })
}
