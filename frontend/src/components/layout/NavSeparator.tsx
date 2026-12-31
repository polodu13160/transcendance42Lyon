import "./NavSeparator.css";

// Temporary visual experiment; remove the two usages to disable it.
export default function NavSeparator({ horizontal = false }: { horizontal?: boolean }) {
    return <div aria-hidden="true" className={`nav-separator ${horizontal ? "nav-separator-horizontal" : "nav-separator-vertical"}`} />;
}
