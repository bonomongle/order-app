import { useState } from 'react'
import Header from './components/Header'
import AdminPage from './pages/AdminPage'
import OrderPage from './pages/OrderPage'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('order')

  return (
    <div className="app">
      <Header currentPage={currentPage} onNavigate={setCurrentPage} />
      {currentPage === 'order' ? <OrderPage /> : <AdminPage />}
    </div>
  )
}

export default App
