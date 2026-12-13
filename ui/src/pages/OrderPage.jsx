import { useEffect, useMemo, useRef, useState } from 'react'
import MenuCard from '../components/MenuCard'
import ShoppingCart from '../components/ShoppingCart'
import { createOrder, getErrorMessage } from '../api'
import {
  formatCartItemLabel,
  getCartItemKey,
  getUnitPrice,
} from '../utils/cart'
import './OrderPage.css'

function OrderPage({ menus, inventory, isLoading, onOrdered }) {
  const [selectedOptionsByMenu, setSelectedOptionsByMenu] = useState({})
  const [cartItems, setCartItems] = useState([])
  const [isOrdering, setIsOrdering] = useState(false)
  const [orderMessage, setOrderMessage] = useState(null)
  const [orderCompleted, setOrderCompleted] = useState(false)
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
    menus.filter((menu) => {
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

    const options = menu.options ?? []
    const selectedOptionIds = selectedOptionsByMenu[menu.id] ?? []
    const unitPrice = getUnitPrice(menu.price, selectedOptionIds, options)
    const optionNames = options
      .filter((option) => selectedOptionIds.includes(option.id))
      .map((option) => option.name)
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

    try {
      await createOrder(
        cartItems.map((item) => ({
          menuId: item.menuId,
          optionIds: item.optionIds,
          quantity: item.quantity,
        })),
      )
      setCartItems([])
      setOrderMessage(null)
      setOrderCompleted(true)
      await onOrdered?.()
    } catch (error) {
      setOrderMessage({
        type: 'error',
        text: getErrorMessage(error),
      })
    } finally {
      setIsOrdering(false)
    }
  }

  return (
    <main className="order-page">
      <section className="order-page__menus">
        {isLoading ? (
          <p className="order-page__message">메뉴를 불러오는 중입니다.</p>
        ) : (
          menus.map((menu) => (
          <MenuCard
            key={menu.id}
            menu={menu}
            stock={stockByMenuId[menu.id] ?? 0}
            cartQuantity={cartQuantityByMenuId[menu.id] ?? 0}
            selectedOptionIds={selectedOptionsByMenu[menu.id] ?? []}
            onOptionChange={(optionIds) => handleOptionChange(menu.id, optionIds)}
            onAddToCart={() => handleAddToCart(menu)}
          />
          ))
        )}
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
          role="alert"
        >
          {orderMessage.text}
        </p>
      )}

      {orderCompleted && (
        <div className="order-dialog" role="presentation">
          <div
            className="order-dialog__panel"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="order-complete-title"
          >
            <h2 id="order-complete-title" className="order-dialog__title">
              주문이 완료되었습니다.
            </h2>
            <button
              type="button"
              className="order-dialog__confirm"
              autoFocus
              onClick={() => setOrderCompleted(false)}
            >
              확인
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

export default OrderPage
