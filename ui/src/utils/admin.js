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

export function isToday(isoString) {
  const date = new Date(isoString)
  const now = new Date()

  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  )
}

export function formatOrderItemSummary(items) {
  return items
    .map((item) => {
      const optionNames = (item.options ?? []).map((option) =>
        typeof option === 'string' ? option : option.name,
      )
      const optionPart = optionNames.length > 0 ? ` (${optionNames.join(', ')})` : ''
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

