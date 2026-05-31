import { formatPrice } from '../utils/cart'
import './ShoppingCart.css'

function ShoppingCart({ items, totalAmount, isOrdering, onOrder, onRemoveItem }) {
  const isEmpty = items.length === 0

  return (
    <section className="shopping-cart">
      <h2 className="shopping-cart__title">장바구니</h2>
      <div className="shopping-cart__content">
        <div className="shopping-cart__orders">
          {isEmpty ? (
            <p className="shopping-cart__empty">장바구니가 비어 있습니다.</p>
          ) : (
            <>
              <div className="shopping-cart__table-head" aria-hidden="true">
                <span>주문 내역</span>
                <span>금액</span>
                <span />
              </div>
              <ul className="shopping-cart__list">
                {items.map((item) => (
                  <li key={item.key} className="shopping-cart__item">
                    <span className="shopping-cart__item-name">
                      {item.label} X {item.quantity}
                    </span>
                    <span className="shopping-cart__item-price">
                      {formatPrice(item.subtotal)}
                    </span>
                    <button
                      type="button"
                      className="shopping-cart__remove-btn"
                      disabled={isOrdering}
                      onClick={() => onRemoveItem(item.key)}
                      aria-label={`${item.label} 취소`}
                    >
                      취소
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="shopping-cart__summary">
          <p className="shopping-cart__total">
            총 금액 <strong>{formatPrice(totalAmount)}</strong>
          </p>
          <button
            type="button"
            className="shopping-cart__order-btn"
            disabled={isEmpty || isOrdering}
            onClick={onOrder}
          >
            {isOrdering ? '주문 중...' : '주문하기'}
          </button>
        </div>
      </div>
    </section>
  )
}

export default ShoppingCart
