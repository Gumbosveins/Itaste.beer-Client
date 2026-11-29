import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import './index.css'
import { applyBrand, isWine } from './lib/brand'
import Home from './pages/Home'
import WineHome from './pages/WineHome'
import MyList from './pages/MyList'
import SignIn from './pages/SignIn'
import { RequireSignIn } from './components/RequireSignIn'
import EmailLink from './pages/EmailLink'
import Cellar from './pages/Cellar'
import CellarAdd from './pages/CellarAdd'
import CellarEdit from './pages/CellarEdit'
import AccountPage from './pages/AccountPage'
import Privacy from './pages/Privacy'
import Pairing from './pages/Pairing'
import Orders from './pages/Orders'
import Cart from './pages/Cart'
import Friends, { FriendJoin } from './pages/Friends'
import { CartPill } from './components/CartPill'
import { FriendRequestNotice } from './components/FriendRequestNotice'
import { SupplierDetail, SupplierList } from './pages/Suppliers'
import How from './pages/How'
import CreateRoom from './pages/CreateRoom'
import RoomSetup from './pages/RoomSetup'
import JoinRoom from './pages/JoinRoom'
import OpenDashboard from './pages/OpenDashboard'
import TasterRoom from './pages/TasterRoom'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'
import TopBeers from './pages/TopBeers'
import BeerStats from './pages/BeerStats'

applyBrand()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={isWine ? <WineHome /> : <Home />} />
        <Route path="/howitworks" element={<How />} />
        <Route path="/create" element={<RequireSignIn>{() => <CreateRoom />}</RequireSignIn>} />
        <Route path="/roomcreate/:roomCode" element={<RoomSetup />} />
        <Route path="/join" element={<RequireSignIn>{() => <JoinRoom />}</RequireSignIn>} />
        <Route path="/opendashboard" element={<OpenDashboard />} />
        <Route path="/userRoom/:roomCode" element={<TasterRoom />} />
        <Route path="/dashboard/:roomCode/:pin" element={<Dashboard />} />
        <Route path="/top" element={<TopBeers />} />
        <Route path="/beer/:beerId" element={<BeerStats />} />
        <Route path="/wine/:beerId" element={<BeerStats />} />
        <Route path="/list" element={<MyList />} />
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signin/email" element={<EmailLink />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/account" element={<AccountPage />} />
        {isWine && (
          <>
            <Route path="/pairing" element={<Pairing />} />
            <Route path="/suppliers" element={<SupplierList />} />
            <Route path="/suppliers/:slug" element={<SupplierDetail />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/friends/join/:code" element={<FriendJoin />} />
            <Route path="/cellar" element={<Cellar />} />
            <Route path="/cellar/add" element={<CellarAdd />} />
            <Route path="/cellar/:id" element={<CellarEdit />} />
          </>
        )}
        <Route path="*" element={<NotFound />} />
      </Routes>
      {isWine && <CartPill />}
      {isWine && <FriendRequestNotice />}
    </BrowserRouter>
    <Toaster position="bottom-right" richColors />
  </StrictMode>,
)
