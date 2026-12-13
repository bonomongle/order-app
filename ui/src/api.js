async function request(path, options = {}) {
  let response

  try {
    response = await fetch(path, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    const error = new Error('서버에 연결할 수 없습니다.')
    error.code = 'NETWORK_ERROR'
    throw error
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(data.message || '요청에 실패했습니다.')
    error.status = response.status
    error.code = data.error
    error.body = data
    throw error
  }

  return data
}

export function getErrorMessage(error) {
  const names = error.body?.menus?.map((menu) => menu.name).filter(Boolean)

  if (names?.length) {
    return `재고가 부족합니다: ${names.join(', ')}`
  }

  return error.message || '요청에 실패했습니다.'
}

export function getMenus() {
  return request('/api/menus')
}

export function getInventory() {
  return request('/api/admin/inventory')
}

export function updateInventory(menuId, stock) {
  return request(`/api/admin/inventory/${menuId}`, {
    method: 'PATCH',
    body: JSON.stringify({ stock }),
  })
}

export function getOrders() {
  return request('/api/orders')
}

export function createOrder(items) {
  return request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ items }),
  })
}

export function updateOrderStatus(orderId, status) {
  return request(`/api/orders/${orderId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
