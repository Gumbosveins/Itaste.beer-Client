import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import './index.css'
import { applyBrand, isWine } from './lib/brand'
import Home from './pages/Home'
import WineHome from './pages/WineHome'
import MyList from './pages/MyList'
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
        <Route path="/create" element={<CreateRoom />} />
        <Route path="/roomcreate/:roomCode" element={<RoomSetup />} />
        <Route path="/join" element={<JoinRoom />} />
        <Route path="/opendashboard" element={<OpenDashboard />} />
        <Route path="/userRoom/:roomCode" element={<TasterRoom />} />
        <Route path="/dashboard/:roomCode/:pin" element={<Dashboard />} />
        <Route path="/top" element={<TopBeers />} />
        <Route path="/beer/:beerId" element={<BeerStats />} />
        <Route path="/wine/:beerId" element={<BeerStats />} />
        <Route path="/list" element={<MyList />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
    <Toaster position="bottom-right" richColors />
  </StrictMode>,
)
