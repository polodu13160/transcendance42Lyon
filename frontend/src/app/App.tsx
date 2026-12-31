import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router";

// Pages
import HomePage from "../pages/HomePage";
import CollectionPage from "../pages/CollectionPage";
import BrowsePage from "../pages/BrowsePage";
import MarketPage from "../pages/MarketPage";
import TradePage from "../pages/TradePage";
import SettingsPage from "../pages/SettingsPage";
import PlayPage from "../pages/PlayPage";
import LeaderboardPage from "../pages/LeaderboardPage"

// Components
import NavBar from "../components/layout/Navbar";
import Modal from "../components/ui/Modal";

import type { User, UserAuth } from "@/types/auth";

// Auth
import LoginForm from "../features/auth/LoginForm";
import RegisterForm from "../features/auth/RegisterForm";

import { logout, verifyAuth } from "@/services/authApi";
import {connectWallet} from "@/services/blockchainApi.ts";
import ProfilePage from "../pages/ProfilePage";

// Types
type ModalType = "login" | "signup" | "passwordChanged" | "accountDeleted" | null;

function saveWalletAddress(user: User) {
    if (user.address_wallet) {
        localStorage.setItem("address_wallet", user.address_wallet);
    } else {
        localStorage.removeItem("address_wallet");
    }
}

export default function App() {

    const [activeModal, setActiveModal] = useState<ModalType>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null)
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState<string | null>(null);
    const walletAddress = currentUser?.address_wallet;
    const [walletBalance, setWalletBalance] = useState<string | null>(null);


    useEffect(() => {
        if (!walletAddress)
            return;

        const socket = connectWallet(walletAddress);

        socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);

                if ("error" in data) {
                    console.error("Wallet:", data.error);
                } else if (typeof data.balance === "string") {
                    setWalletBalance(data.balance);
                }
            } catch (error) {
                console.error("Invalid wallet message", error);
            }
        };

        return () => {
            socket.onmessage = null;
            socket.close();
        };
    }, [walletAddress]);

    function closeModal(): void {
        setActiveModal(null);
    }

    function handleNicknameChange(nickname: string) {
        setCurrentUser((user) => {
            if (!user || user.id_user !== currentUser?.id_user)
                return user

            return {...user, nick_name: nickname}
        })
    }

    function handleAuth(auth: UserAuth): void {
        if (!auth.access_token)
            return
        localStorage.setItem("access_token", auth.access_token)
        saveWalletAddress(auth.user)
        setCurrentUser(auth.user)
        closeModal()
    }

    function clearSession() {
        localStorage.removeItem("access_token");
        localStorage.removeItem("address_wallet");
        setCurrentUser(null);
        setWalletBalance(null);
        setLogoutError(null);
        closeModal();
    }

    function handlePasswordChanged() {
        clearSession();
        setActiveModal("passwordChanged");
    }

    function handleAccountDeleted() {
        clearSession();
        setActiveModal("accountDeleted");
    }

    async function handleLogout() {
        if (isLoggingOut) return;

        setIsLoggingOut(true);
        setLogoutError(null);
        try {
            const token = localStorage.getItem("access_token");
            if (token) await logout(token);

            clearSession();
        } catch {
            setLogoutError("Unable to log out. Please try again.");
        } finally {
            setIsLoggingOut(false);
        }
    }

    useEffect(() => {
        async function checkSavedToken() {
            const token = localStorage.getItem("access_token");

            if (!token) {
                localStorage.removeItem("address_wallet");
                setIsCheckingAuth(false);
                return;
            }

            try {
                const result = await verifyAuth(token);
                saveWalletAddress(result.user);
                setCurrentUser(result.user);
            } catch {
                localStorage.removeItem("access_token");
                localStorage.removeItem("address_wallet");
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
                        userName={currentUser?.nick_name}
                        onOpenLogin={() => setActiveModal("login")}
                        onOpenSignup={() => setActiveModal("signup")}
                        isAuth={currentUser !== null}
                        onLogout={handleLogout}
                        isLoggingOut={isLoggingOut}
                        walletBalance={walletBalance}
                    />

                    {activeModal !== null && (
                        <Modal onClose={closeModal}>

                            {activeModal === "accountDeleted" && (
                                <div className="text-center">
                                    <p role="status" className="mb-4 text-foreground">Your account has been deleted.</p>
                                    <button type="button" className="button-primary rounded-xl px-4 py-2 font-bold" onClick={closeModal}>
                                        Back to home
                                    </button>
                                </div>
                            )}
                            {activeModal === "passwordChanged" && (
                                <p role="status" className="mb-4 text-center text-accent">
                                    Password updated. Sign in again with your new password.
                                </p>
                            )}
                            {(activeModal === "login" || activeModal === "passwordChanged") && (
                                <LoginForm onOpenSignup={() => setActiveModal("signup")} onAuthSucces={handleAuth} />
                            )}

                            {activeModal === "signup" && (
                                <RegisterForm onOpenLogin={() => setActiveModal("login")} />
                            )}

                        </Modal>
                    )}

                    <main className="min-w-0 flex-1">
                        {logoutError && <p role="alert" className="p-4 text-sm text-foreground">{logoutError}</p>}
                        {!isCheckingAuth && (
                            <Routes key={currentUser?.id_user ?? "guest"}>
                                <Route path="/" element={<HomePage currentUser={currentUser} isCheckingAuth={isCheckingAuth} />} />
                                <Route element={currentUser ? <Outlet /> : <Navigate to="/" replace />}>
                                    <Route path="/collection" element={<CollectionPage />} />
                                    <Route path="/market" element={<MarketPage walletBalance={walletBalance} />} />
                                    <Route path="/browse-all" element={<BrowsePage />} />
                                    <Route path="/profil" element={<ProfilePage address={walletAddress} username={currentUser?.nick_name} />} />
                                    <Route path="/profil/:username" element={<ProfilePage />} />
                                    <Route path="/settings" element={<SettingsPage username={currentUser?.nick_name} onNicknameChange={handleNicknameChange} onPasswordChanged={handlePasswordChanged} onAccountDeleted={handleAccountDeleted} />} />
                                    <Route path="/trade" element={<TradePage />} />
                                    <Route path="/play" element={<PlayPage />} />
                                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                                </Route>
                            </Routes>
                        )}
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}
