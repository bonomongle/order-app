export function formatPrice(amount) {
  return `${amount.toLocaleString('ko-KR')}원`
}

export function getCartItemKey(menuId, optionIds) {
  return `${menuId}:${[...optionIds].sort().join(',')}`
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
