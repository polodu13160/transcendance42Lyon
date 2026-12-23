import DesktopNavBar from "./DesktopNavBar";
import MobileNavBar from "./MobileNavBar";

interface NavBarProps {
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean;
    onLogout: () => void;
    isLoggingOut: boolean;
    walletBalance: string | null;
    userName: string | undefined;
}

export default function NavBar({walletBalance, ...props}: NavBarProps) {

    return (
        <>
            <div className="hidden md:block">
                <DesktopNavBar {...props} walletBalance={walletBalance} />
            </div>

            <div className="block md:hidden">
                <MobileNavBar {...props} />
            </div>
        </>
    );
}
