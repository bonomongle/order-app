import { useMemo, useState } from 'react'
import MenuCard from '../components/MenuCard'
import ShoppingCart from '../components/ShoppingCart'
import { MENU_OPTIONS, MENUS } from '../data/menus'
import {
  formatCartItemLabel,
  getCartItemKey,
  getUnitPrice,
} from '../utils/cart'
import './OrderPage.css'

function OrderPage({ onOrderSubmit }) {
  const [selectedOptionsByMenu, setSelectedOptionsByMenu] = useState({})
  const [cartItems, setCartItems] = useState([])
  const [isOrdering, setIsOrdering] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems],
  )

  const handleOptionChange = (menuId, optionIds) => {
    setSelectedOptionsByMenu((prev) => ({
      ...prev,
      [menuId]: optionIds,
    }))
  }

  const handleAddToCart = (menu) => {
    const selectedOptionIds = selectedOptionsByMenu[menu.id] ?? []
    const unitPrice = getUnitPrice(menu.price, selectedOptionIds, MENU_OPTIONS)
    const optionNames = MENU_OPTIONS.filter((option) =>
      selectedOptionIds.includes(option.id),
    ).map((option) => option.name)
    const key = getCartItemKey(menu.id, selectedOptionIds)

    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key)

      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: item.quantity + 1,
                subtotal: (item.quantity + 1) * item.unitPrice,
              }
            : item,
        )
      }

      return [
        ...prev,
        {
          key,
          menuId: menu.id,
          menuName: menu.name,
          label: formatCartItemLabel(menu.name, optionNames),
          optionIds: selectedOptionIds,
          optionNames,
          quantity: 1,
          unitPrice,
          subtotal: unitPrice,
        },
      ]
    })

    setSelectedOptionsByMenu((prev) => ({
      ...prev,
      [menu.id]: [],
    }))
    setOrderMessage('')
  }

  const handleRemoveFromCart = (key) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key))
    setOrderMessage('')
  }

  const handleOrder = async () => {
    if (cartItems.length === 0 || isOrdering) {
      return
    }

    setIsOrdering(true)
    setOrderMessage('')

    const orderPayload = {
      items: cartItems.map((item) => ({
        menuId: item.menuId,
        menuName: item.menuName,
        options: item.optionNames,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
      totalAmount,
    }

    try {
      // 백엔드 연동 전까지는 로컬에서 주문 성공 처리
      await new Promise((resolve) => setTimeout(resolve, 500))
      onOrderSubmit?.(orderPayload)
      setCartItems([])
      setOrderMessage('주문이 완료되었습니다.')
    } catch {
      setOrderMessage('주문에 실패했습니다. 다시 시도해 주세요.')
    } finally {
      setIsOrdering(false)
    }
  }

  return (
    <main className="order-page">
      <section className="order-page__menus">
        {MENUS.map((menu) => (
          <MenuCard
            key={menu.id}
            menu={menu}
            selectedOptionIds={selectedOptionsByMenu[menu.id] ?? []}
            onOptionChange={(optionIds) => handleOptionChange(menu.id, optionIds)}
            onAddToCart={() => handleAddToCart(menu)}
          />
        ))}
      </section>

      <ShoppingCart
        items={cartItems}
        totalAmount={totalAmount}
        isOrdering={isOrdering}
        onOrder={handleOrder}
        onRemoveItem={handleRemoveFromCart}
      />

      {orderMessage && (
        <p className="order-page__message" role="status">
          {orderMessage}
        </p>
      )}
    </main>
  )
}

export default OrderPage
