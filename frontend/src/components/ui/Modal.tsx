import type { ReactNode, MouseEvent } from "react";
import { RxCross2 } from "react-icons/rx";

interface ModalProps {
    onClose: () => void;
    children: ReactNode;
    maxWidth?: "max-w-xl" | "max-w-3xl";
}

export default function Modal(props: ModalProps) {

    function handleOverlayClick(event: MouseEvent<HTMLDivElement>): void {
        if (event.target === event.currentTarget) {
            props.onClose();
        }
    }

    return (
        <div
            onClick={handleOverlayClick}
            className="fixed inset-0 z-50 flex h-dvh items-center justify-center bg-black/50 p-4"
        >

            <div
                role="dialog"
                aria-modal="true"
                className={`relative max-h-full w-full ${props.maxWidth ?? "max-w-xl"} overflow-y-auto rounded-3xl border-2 border-border bg-surface-raised px-5 py-8 text-foreground shadow-2xl shadow-black/30 sm:px-8`}
            >

                <button
                    type="button"
                    onClick={props.onClose}
                    aria-label="Fermer"
                    className="absolute top-4 right-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border hover:bg-black/30 active:bg-black/50"
                >
                    <RxCross2 />
                </button>

                {props.children}

            </div>

        </div>
    );
}
