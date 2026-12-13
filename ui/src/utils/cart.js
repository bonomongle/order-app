export function formatPrice(amount) {
  return `${amount.toLocaleString('ko-KR')}원`
}

export function getCartItemKey(menuId, optionIds) {
  const sortedOptionIds = [...optionIds].sort((a, b) => a - b || String(a).localeCompare(String(b)))
  return `${menuId}:${sortedOptionIds.join(',')}`
}

export function getUnitPrice(basePrice, selectedOptionIds, options) {
  const optionTotal = options
    .filter((option) => selectedOptionIds.includes(option.id))
    .reduce((sum, option) => sum + option.price, 0)

  return basePrice + optionTotal
}

export function formatCartItemLabel(menuName, optionNames) {
  if (optionNames.length === 0) {
    return menuName
  }

  return `${menuName} (${optionNames.join(', ')})`
}
