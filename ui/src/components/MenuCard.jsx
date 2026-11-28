import { MENU_OPTIONS } from '../data/menus'
import { formatPrice } from '../utils/cart'
import './MenuCard.css'

function MenuCard({
  menu,
  stock,
  cartQuantity,
  selectedOptionIds,
  onOptionChange,
  onAddToCart,
}) {
  const isSoldOut = stock === 0
  const canAdd = cartQuantity < stock

  const toggleOption = (optionId) => {
    if (selectedOptionIds.includes(optionId)) {
      onOptionChange(selectedOptionIds.filter((id) => id !== optionId))
      return
    }

    onOptionChange([...selectedOptionIds, optionId])
  }

  return (
    <article className={`menu-card${isSoldOut ? ' menu-card--sold-out' : ''}`}>
      <div className="menu-card__image-wrap">
        <img src={menu.image} alt={menu.name} className="menu-card__image" />
      </div>
      <div className="menu-card__body">
        <div className="menu-card__heading">
          <h2 className="menu-card__name">{menu.name}</h2>
          {isSoldOut && <span className="menu-card__sold-out">품절</span>}
        </div>
        <p className="menu-card__price">{formatPrice(menu.price)}</p>
        <p className="menu-card__description">{menu.description}</p>
        <ul className="menu-card__options">
          {MENU_OPTIONS.map((option) => (
            <li key={option.id}>
              <label className="menu-card__option">
                <input
                  type="checkbox"
                  checked={selectedOptionIds.includes(option.id)}
                  disabled={isSoldOut}
                  onChange={() => toggleOption(option.id)}
                />
                <span>
                  {option.name} ({option.price > 0 ? `+${formatPrice(option.price)}` : '+0원'})
                </span>
              </label>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="menu-card__add-btn"
          disabled={!canAdd}
          onClick={onAddToCart}
        >
          담기
        </button>
      </div>
    </article>
  )
}

export default MenuCard
