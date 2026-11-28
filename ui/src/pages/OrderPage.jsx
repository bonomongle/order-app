import { useEffect, useMemo, useRef, useState } from 'react'
import MenuCard from '../components/MenuCard'
import ShoppingCart from '../components/ShoppingCart'
import { MENU_OPTIONS, MENUS } from '../data/menus'
import {
  formatCartItemLabel,
  getCartItemKey,
  getUnitPrice,
} from '../utils/cart'
import './OrderPage.css'

function OrderPage({ inventory, onOrderSubmit }) {
  const [selectedOptionsByMenu, setSelectedOptionsByMenu] = useState({})
  const [cartItems, setCartItems] = useState([])
  const [isOrdering, setIsOrdering] = useState(false)
  const [orderMessage, setOrderMessage] = useState(null)
  const pendingAddByMenuId = useRef({})

  useEffect(() => {
    pendingAddByMenuId.current = {}
  })

  const totalAmount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems],
  )

  const stockByMenuId = useMemo(
    () => Object.fromEntries(inventory.map((item) => [item.menuId, item.stock])),
    [inventory],
  )

  const cartQuantityByMenuId = useMemo(
    () =>
      cartItems.reduce((acc, item) => {
        acc[item.menuId] = (acc[item.menuId] ?? 0) + item.quantity
        return acc
      }, {}),
    [cartItems],
  )

  const getShortageNames = () =>
    MENUS.filter((menu) => {
      const quantity = cartQuantityByMenuId[menu.id] ?? 0
      return quantity > (stockByMenuId[menu.id] ?? 0)
    }).map((menu) => menu.name)

  const handleOptionChange = (menuId, optionIds) => {
    setSelectedOptionsByMenu((prev) => ({
      ...prev,
      [menuId]: optionIds,
    }))
  }

  const handleAddToCart = (menu) => {
    const stock = stockByMenuId[menu.id] ?? 0
    const inCart = cartQuantityByMenuId[menu.id] ?? 0
    const pending = pendingAddByMenuId.current[menu.id] ?? 0

    if (inCart + pending >= stock) {
      setOrderMessage({
        type: 'error',
        text: `${menu.name}의 재고가 부족합니다.`,
      })
      return
    }

    pendingAddByMenuId.current[menu.id] = pending + 1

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
    setOrderMessage(null)
  }

  const handleRemoveFromCart = (key) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key))
    setOrderMessage(null)
  }

  const handleOrder = async () => {
    if (cartItems.length === 0 || isOrdering) {
      return
    }

    const shortageNames = getShortageNames()

    if (shortageNames.length > 0) {
      setOrderMessage({
        type: 'error',
        text: `재고가 부족합니다: ${shortageNames.join(', ')}`,
      })
      return
    }

    setIsOrdering(true)
    setOrderMessage(null)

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
      setOrderMessage({ type: 'success', text: '주문이 완료되었습니다.' })
    } catch {
      setOrderMessage({
        type: 'error',
        text: '주문에 실패했습니다. 다시 시도해 주세요.',
      })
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
            stock={stockByMenuId[menu.id] ?? 0}
            cartQuantity={cartQuantityByMenuId[menu.id] ?? 0}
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
        <p
          className={`order-page__message order-page__message--${orderMessage.type}`}
          role={orderMessage.type === 'error' ? 'alert' : 'status'}
        >
          {orderMessage.text}
        </p>
      )}
    </main>
  )
}

export default OrderPage
