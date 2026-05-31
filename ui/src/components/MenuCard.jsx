import { MENU_OPTIONS } from '../data/menus'
import { formatPrice } from '../utils/cart'
import './MenuCard.css'

function MenuCard({ menu, selectedOptionIds, onOptionChange, onAddToCart }) {
  const toggleOption = (optionId) => {
    if (selectedOptionIds.includes(optionId)) {
      onOptionChange(selectedOptionIds.filter((id) => id !== optionId))
      return
    }

    onOptionChange([...selectedOptionIds, optionId])
  }

  return (
    <article className="menu-card">
      <div className="menu-card__image-wrap">
        <img src={menu.image} alt={menu.name} className="menu-card__image" />
      </div>
      <div className="menu-card__body">
        <h2 className="menu-card__name">{menu.name}</h2>
        <p className="menu-card__price">{formatPrice(menu.price)}</p>
        <p className="menu-card__description">{menu.description}</p>
        <ul className="menu-card__options">
          {MENU_OPTIONS.map((option) => (
            <li key={option.id}>
              <label className="menu-card__option">
                <input
                  type="checkbox"
                  checked={selectedOptionIds.includes(option.id)}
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
          onClick={onAddToCart}
        >
          담기
        </button>
      </div>
    </article>
  )
}

export default MenuCard
