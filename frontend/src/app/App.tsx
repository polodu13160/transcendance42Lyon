import { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router";

// Pages
import HomePage from "../pages/HomePage";
import NotFoundPage from "../pages/NotFoundPage";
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

import type { RegisterRequest, User, UserAuth } from "@/types/auth";

// Auth
import LoginForm from "../features/auth/LoginForm";
import RegisterForm from "../features/auth/RegisterForm";

import TwoFactorForm from "../features/auth/TwoFactorForm";
import { login, register, is2FAValidated, logout, verifyAuth } from "@/services/authApi";
import useWalletBalance from "@/hooks/useWalletBalance";
import ProfilePage from "../pages/ProfilePage";

// Types
type ModalType = "login" | "signup" | "twoFactor" | "passwordChanged" | "accountDeleted" | null;

function saveWalletAddress(user: User) {
    if (user.address_wallet) {
        localStorage.setItem("address_wallet", user.address_wallet);
    } else {
        localStorage.removeItem("address_wallet");
    }
}

export default function App() {

    const [activeModal, setActiveModal] = useState<ModalType>(null);
    const [pendingAuth, setPendingAuth] = useState<UserAuth | null>(null);
    const authAttempt = useRef(0);
    const [currentUser, setCurrentUser] = useState<User | null>(null)
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const [logoutError, setLogoutError] = useState<string | null>(null);
    const walletAddress = currentUser?.address_wallet;
    const walletBalance = useWalletBalance(walletAddress)

    function openModal(modal: ModalType) {
        authAttempt.current++
        setPendingAuth(null)
        setActiveModal(modal)
    }

    function closeModal(): void {
        openModal(null)
    }

    function cancelSession(token: string) {
        void logout(token).catch(() => console.log("Error closing session"))
    }

    function handleCloseModal() {
        if (pendingAuth?.access_token)
            cancelSession(pendingAuth.access_token)
        closeModal()
    }

    async function handleRegister(info: RegisterRequest) {
        const attempt = ++authAttempt.current
        await register(info)
        if (attempt !== authAttempt.current)
            return

        try {
            await handleLogin(info.user_email, info.password)
        } catch {
            throw new Error("Account created. Please log in to finish verification.")
        }
    }

    async function handleLogin(username: string, password: string) {
        const attempt = ++authAttempt.current
        const auth = await login(username, password)
        const token = auth.access_token
        if (!token)
            throw new Error("Missing session token. Please log in again.")

        if (attempt !== authAttempt.current) {
            cancelSession(token)
            return
        }

        try {
            const validated = await is2FAValidated(token)
            if (attempt !== authAttempt.current) {
                cancelSession(token)
                return
            }

            if (validated) {
                handleAuth(auth)
                return
            }

            setPendingAuth(auth)
            setActiveModal("twoFactor")
        } catch (error) {
            cancelSession(token)
            throw error
        }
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

    function handleVerified() {
        if (pendingAuth)
            handleAuth(pendingAuth)
    }

    function clearSession() {
        localStorage.removeItem("access_token");
        localStorage.removeItem("address_wallet");
        setCurrentUser(null);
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
                        onOpenLogin={() => openModal("login")}
                        onOpenSignup={() => openModal("signup")}
                        isAuth={currentUser !== null}
                        onLogout={handleLogout}
                        isLoggingOut={isLoggingOut}
                        walletBalance={walletBalance}
                    />

                    {activeModal !== null && (
                        <Modal onClose={handleCloseModal}>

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
                                <LoginForm onOpenSignup={() => openModal("signup")} onLogin={handleLogin} />
                            )}

                            {activeModal === "signup" && (
                                <RegisterForm onRegister={handleRegister} onOpenLogin={() => openModal("login")} />
                            )}

                            {activeModal === "twoFactor" && pendingAuth?.access_token && (
                                <TwoFactorForm token={pendingAuth.access_token} onVerified={handleVerified} />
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
                                <Route path="*" element={<NotFoundPage />} />
                            </Routes>
                        )}
                    </main>
                </div>
            </div>
        </BrowserRouter>
    );
}
