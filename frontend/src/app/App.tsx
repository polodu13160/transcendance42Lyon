import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router";

// Pages
import HomePage from "../pages/HomePage";
import CollectionPage from "../pages/CollectionPage";
import Browse from "../pages/BrowsePage";
import MarketPage from "../pages/MarketPage";
import TradePage from "../pages/TradePage";
import SettingsPage from "../pages/SettingsPage";
import ProfilPage from "../pages/ProfilePage";
import PlayPage from "../pages/PlayPage";
import LeaderboardPage from "../pages/LeaderboardPage"

// Components
import NavBar from "../components/layout/Navbar";
import Modal from "../components/ui/Modal";

import type { User, UserAuth } from "@/types/auth";

// Auth
import LoginForm from "../features/auth/LoginForm";
import RegisterForm from "../features/auth/RegisterForm";

import { verifyAuth } from "@/services/authApi";
import BrowsePage from "../pages/BrowsePage";

// Types
type ModalType = "login" | "signup" | null;

export default function App() {

    const [activeModal, setActiveModal] = useState<ModalType>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null)
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);

    function closeModal(): void {
        setActiveModal(null);
    }

    function handleAuth(auth: UserAuth): void {
        if (!auth.access_token)
            return
        localStorage.setItem("access_token", auth.access_token)
        setCurrentUser(auth.user)
        closeModal()
    }


    useEffect(() => {
        async function checkSavedToken() {
            const token = localStorage.getItem("access_token");

            if (!token) {
                setIsCheckingAuth(false);
                return;
            }

            try {
                const result = await verifyAuth(token);
                setCurrentUser(result.user);
            } catch {
                localStorage.removeItem("access_token");
                setCurrentUser(null);
            } finally {
                setIsCheckingAuth(false);
            }
        }

        void checkSavedToken();
    }, []);

    return (
        <BrowserRouter>
            <div className="app-shell min-h-svh min-h-dvh">
                <div className="app-particles" aria-hidden="true" />
                <div className="relative z-10 flex min-h-dvh">
                    <NavBar
                        onOpenLogin={() => setActiveModal("login")}
                        onOpenSignup={() => setActiveModal("signup")}
                        isAuth={currentUser !== null}
                    />

                    {activeModal !== null && (
                        <Modal onClose={closeModal}>

                            {activeModal === "login" && (
                                <LoginForm onOpenSignup={() => setActiveModal("signup")} onAuthSucces={handleAuth} />
                            )}

                            {activeModal === "signup" && (
                                <RegisterForm onOpenLogin={() => setActiveModal("login")} />
                            )}

                        </Modal>
                    )}

                    <main className="min-w-0 flex-1">
                        <Routes>
                            <Route path="/" element={<HomePage currentUser={currentUser} isCheckingAuth={isCheckingAuth} />} />
                            <Route path="/collection" element={<CollectionPage />} />
                            <Route path="/market" element={<MarketPage />} />
                            <Route path="/browse-all" element={<BrowsePage />} />
                            <Route path="/profil" element={<ProfilPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="/trade" element={<TradePage />} />
                            <Route path="/play" element={<PlayPage />} />
                            <Route path="/leaderboard" element={<LeaderboardPage />} />
                        </Routes>
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}
