import DesktopNavBar from "./DesktopNavBar";
import MobileNavBar from "./MobileNavBar";

interface NavBarProps {
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean
}

export default function NavBar(props: NavBarProps) {

    return (
        <>
            <div className="hidden md:block">
                <DesktopNavBar
                    onOpenLogin={props.onOpenLogin}
                    onOpenSignup={props.onOpenSignup}
                    isAuth={props.isAuth}
                />
            </div>

            <div className="block md:hidden">
                <MobileNavBar
                    onOpenLogin={props.onOpenLogin}
                    onOpenSignup={props.onOpenSignup}
                    // isAuth={props.isAuth}
                />
            </div>
        </>
    );
}
