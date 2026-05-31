import './Header.css'

function Header({ currentPage, onNavigate }) {
  return (
    <header className="header">
      <h1 className="header__brand">COZY</h1>
      <nav className="header__nav">
        <button
          type="button"
          className={`header__tab ${currentPage === 'order' ? 'header__tab--active' : ''}`}
          onClick={() => onNavigate('order')}
        >
          주문하기
        </button>
        <button
          type="button"
          className={`header__tab ${currentPage === 'admin' ? 'header__tab--active' : ''}`}
          onClick={() => onNavigate('admin')}
        >
          관리자
        </button>
      </nav>
    </header>
  )
}

export default Header
