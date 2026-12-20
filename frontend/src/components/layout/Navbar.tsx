import DesktopNavBar from "./DesktopNavBar";
import MobileNavBar from "./MobileNavBar";

interface NavBarProps {
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean;
    onLogout: () => void;
    isLoggingOut: boolean;
}

export default function NavBar(props: NavBarProps) {

    return (
        <>
            <div className="hidden md:block">
                <DesktopNavBar {...props} />
            </div>

            <div className="block md:hidden">
                <MobileNavBar {...props} />
            </div>
        </>
    );
}
