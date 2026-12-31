import { NavLink } from "react-router";

interface NavProps {
    linkTo: string;
    imgSrc: string;
    pageName: string;
    disabled: boolean;
}

export default function NavButton(props: NavProps) {

    const basics = "flex md:flex-row flex-col justify-center md:justify-start items-center text-center md:text-left w-full min-w-0 gap-1 md:gap-2 p-1 scale-90 md:scale-100 md:p-3 text-[12px] md:text-sm rounded-xl transition-colors duration-200 ease-in-out";

    function getNavLinkClass({ isActive }: { isActive: boolean }) {
        return isActive
            ? basics + " text-action bg-accent-surface shadow-[inset_4px_0_0_0_var(--color-accent)]"
            : basics + " text-muted hover:text-accent hover:bg-accent-surface/50";
    }

    const content = (
        <>
            <img
                className="w-6 h-6 shrink-0"
                src={props.imgSrc}
                alt=""
            />
            <span className="min-w-0">{props.pageName}</span>
        </>
    );

    if (props.disabled) {
        return (
            <button type="button" disabled className={basics + " cursor-not-allowed text-muted opacity-50"}>
                {content}
            </button>
        );
    }

    return (
        <NavLink to={props.linkTo} className={getNavLinkClass}>
            {content}
        </NavLink>
    );
}