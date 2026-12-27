import {useLocation} from "react-router";
import NavButton from "../ui/NavButton";
import NavSeparator from "../ui/NavSeparator";
import MoreButton from "./MoreButton";

// Images
// import logo_dark from "../../assets/logo/logo_dark.svg";
import packImg from "../../assets/icons/pack_dark.svg";
import collectionImg from "../../assets/icons/collection_night.svg";
import storeImg from "../../assets/icons/store.svg";
import circleImg from "../../assets/icons/circle_plus.svg"
import bookImg from "../../assets/icons/book-open.svg"


interface MobileNavBarProps {
    onOpenLogin: () => void;
    onOpenSignup: () => void;
    isAuth: boolean;
    onLogout: () => void;
    isLoggingOut: boolean;
}

export default function MobileNavBar(props: MobileNavBarProps) {
    const location = useLocation();

    return (
        <div className="fixed inset-x-0 bottom-0 z-50 flex shrink-0 flex-row items-center border-t-2 border-t-border bg-surface p-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
            <NavSeparator horizontal />
            <nav className="flex w-full gap-2">
                <div className="flex-1 min-w-0">
                    <NavButton disabled={!props.isAuth} linkTo="/browse-all" imgSrc={bookImg} pageName="Browse All" />
                </div>
                <div className="flex-1 min-w-0">
                    <NavButton disabled={!props.isAuth} linkTo="/collection" imgSrc={collectionImg} pageName="Collection" />
                </div>


                <div className="flex-1 min-w-0">
                    <NavButton disabled={!props.isAuth} linkTo="/" imgSrc={packImg} pageName="Open Pack" />
                </div>  

                <div className="flex-1 min-w-0">
                    <NavButton disabled={!props.isAuth} linkTo="/market" imgSrc={storeImg} pageName="Market" />
                </div>

                <div className="flex-1 min-w-0">
                    <MoreButton
                        key={location.key}
                        imgSrc={circleImg}
                        pageName="More"
                        {...props}
                    />
                </div>
            </nav>
        </div>
    )
}
